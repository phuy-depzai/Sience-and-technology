# Báo cáo sự cố node STM32F103 / DS3231

**Ngày lập:** 16/12/2026  
**Project PlatformIO:** `/home/phuyy/Documents/PlatformIO/Projects/driver`  
**Board cấu hình:** `bluepill_f103c8`, Arduino framework, upload qua ST-Link/OpenOCD

## 1. Hiện tượng

- Node mới bật đã chạy và gửi dữ liệu ổn định trong ba chu kỳ đầu; sau đó dừng ở chu kỳ tiếp theo (người dùng mô tả “tới lần 4 là cúc”).
- LED nguồn vẫn sáng. Người dùng xác nhận nguồn không phải vấn đề.
- Sau khi lỗi xuất hiện, đưa BOOT0=0, BOOT1=0 và nhấn reset nhưng node vẫn không chạy lại theo quan sát hiện tại.
- ST-Link/PlatformIO báo OpenOCD không kết nối được target:

  ```text
  Error: init mode failed (unable to connect to the target)
  ** OpenOCD init failed **
  ```

- Trước đó người dùng đã thử BOOT0=1, BOOT1=0. Trạng thái BOOT tại đúng thời điểm node dừng không được quan sát/xác nhận.

## 2. Dữ liệu nhận từ gateway

| STT | received_at | node_id | node_ts | Khoảng cách so với bản trước |
|---:|---|---|---|---:|
| 3938 | 2026-12-16 14:54:01.221 | 001 | 231457 | — |
| 3939 | 2026-12-16 14:59:11.090 | 001 | 232007 | 310 giây |
| 3940 | 2026-12-16 15:04:11.198 | 001 | 232507 | 300 giây |

Các bản tin đều parse thành công (`parsed=1`). Dữ liệu chứng minh node đã hoàn thành ít nhất ba chu kỳ gửi liên tiếp. Bản tin thứ tư chưa có trong dữ liệu được cung cấp.

Nếu `received_at` đang hiển thị theo giờ Việt Nam, `node_ts` đang lệch khoảng **+8 giờ 20 phút 56 giây** so với giờ nhận ở cả ba dòng. Cần xác nhận múi giờ và cách gateway ghi `received_at` trước khi kết luận đây là sai lệch của DS3231.

## 3. Đối chiếu firmware

- Cấu hình PlatformIO dùng `upload_protocol = stlink`; vì vậy lệnh Upload gọi OpenOCD/ST-Link qua SWD. Gạt BOOT0 sang ROM bootloader không làm giao thức upload hiện tại tự chuyển sang UART.
- Trên STM32F103, BOOT0=1, BOOT1=0 chọn System Memory bootloader; BOOT0=1, BOOT1=1 chọn SRAM; BOOT0=0 chọn Main Flash với BOOT1 ở mức nào cũng được. BOOT strap không xóa flash.
- Firmware có gọi `__HAL_AFIO_REMAP_SWJ_NOJTAG()`, lệnh này tắt JTAG nhưng vẫn giữ SWD.
- Firmware có gọi `HAL_PWR_EnterSTOPMode(..., WFI)` sau khi cấu hình báo thức RTC. Đây là một khả năng liên quan đến việc mất bản tin ở chu kỳ sau. Tuy nhiên, STOP mode tự nó chưa giải thích được việc app không chạy lại sau reset/power cycle khi BOOT0 thật sự ở mức thấp.
- Lệnh reset phải làm MCU chạy lại từ reset vector nếu NRST hoạt động và BOOT0 được lấy mẫu ở mức thấp. Chưa có phép đo điện áp tại chân NRST/BOOT0 để xác nhận.

## 4. Các chỉnh sửa thư viện đã làm trong project `driver`

- Thêm khai báo và định nghĩa `SGP41::startConditioning()` vì `src/main.cpp` gọi hàm này nhưng thư viện trước đó chưa có.
- Thêm định nghĩa `SGP41::heaterOff()` vì linker báo `undefined reference`.
- Chưa chạy build/upload sau chỉnh sửa `heaterOff()`; lỗi OpenOCD hiện tại là lỗi kết nối target, không phải bằng chứng code đã nạp thành công.

## 5. Nhận định hiện tại

Chưa đủ bằng chứng để kết luận MCU hỏng, firmware bị treo, hay PCB hàn lỗi. Ba bản tin xác nhận node từng chạy; lỗi bắt đầu sau đó. OpenOCD hiện không bắt được target nên chưa thể xác minh trạng thái flash hoặc debug PC. LED nguồn sáng chỉ xác nhận có nguồn tại mạch chỉ thị, không xác nhận MCU thoát reset hay đang chạy code.

Các nhánh cần phân biệt:

1. Node vẫn ở STOP / không nhận được báo thức RTC hoặc đường đánh thức.
2. BOOT0 hoặc NRST tại chân MCU không ở mức như jumper/nút thể hiện.
3. Kết nối SWD (PA13/PA14/NRST/GND) hoặc đường mạch bị lỗi/tải bởi ngoại vi.
4. MCU/flash hoặc mối hàn liên quan bị lỗi.

## 6. Thứ tự kiểm tra đề xuất

1. Đặt BOOT0=0, BOOT1=0 và đo **ngay tại chân MCU** để xác nhận BOOT0 thực sự thấp.
2. Đo NRST so với GND: gần 3.3 V khi thả nút, gần 0 V khi nhấn, rồi trở lại gần 3.3 V khi nhả.
3. Kết nối ST-Link đủ GND, SWDIO=PA13, SWCLK=PA14 và NRST; dùng chế độ **Connect under reset** với SWD clock thấp. Thử giữ NRST thấp trong lúc bắt đầu connect rồi nhả theo yêu cầu của tool.
4. Nếu vẫn không bắt được target, kiểm tra thông mạch PA13/PA14/NRST và xem có ngoại vi nào đang kéo các đường này. Chỉ erase/nạp lại sau khi probe kết nối được.
5. Nếu kết nối lại được và firmware chạy nhưng tiếp tục dừng sau vài chu kỳ, bật log UART/debug hoặc tạm thay STOP bằng delay/reinit để cô lập nhánh RTC alarm/STOP trước khi sửa cơ chế ngủ.

**Các phép đo còn thiếu:** mức BOOT0 tại chân MCU; NRST lúc nhấn/thả; SWD clock đã thử; xác nhận có/không bản tin thứ tư; thời điểm chính xác khi node ngừng; múi giờ của `received_at`.
