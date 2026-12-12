# Cấu hình số mẫu và timestamp — Final_v1

Đã chỉnh `Node.cpp` theo yêu cầu: **PMS7003 và ZE07-CO thu 42 mẫu mỗi chu kỳ**, còn **DPS310, SHT31 và INA226 thu mục tiêu 423 mẫu**.

## Cấu hình sau chỉnh

| Cảm biến | Số mẫu mục tiêu | Cách lấy mẫu | Giá trị gửi |
|---|---:|---|---|
| SHT31 (nhiệt độ, độ ẩm) | 423 mẫu hợp lệ | Mỗi vòng đo: bắt đầu chuyển đổi, chờ 20 ms rồi đọc; vòng lặp chờ thêm 180 ms (xấp xỉ 200 ms/mẫu, chưa tính giao dịch I²C/SGP41) | Lọc nhóm 9: trung vị mỗi nhóm, rồi trung bình các trung vị. 423 chia hết cho 9 nên toàn bộ mẫu được đưa vào lọc |
| INA226 (điện áp, dòng) | 423 mẫu hợp lệ cùng các lần SHT31 | Đọc mỗi vòng đo chính; ngoài ra có pha scan 30 giây để thu min/max | Giá trị lọc gửi gói A; min/max gửi gói B |
| PMS7003 (PM1, PM2.5, PM10) | 42 frame hợp lệ mới | Poll parser liên tục; mỗi frame hợp lệ mới được tính là một mẫu. Parser cũng được chạy trong pha scan để tránh bỏ dữ liệu UART | Trung bình các mẫu đã thu trong cửa sổ đo |
| ZE07-CO | 42 frame hợp lệ | Đọc và kiểm checksum frame UART liên tục trong cửa sổ đo. Đã bỏ đoạn code trước đây xả byte UART trong lúc đo, vốn làm mất frame CO | Trung bình các mẫu đã thu trong cửa sổ đo |
| DPS310 (áp suất) | 423 lần đọc hợp lệ | Poll tối đa mỗi 200 ms; mỗi event áp suất trong dải hợp lệ được tính là một mẫu | Trung bình các mẫu đã thu trong cửa sổ đo |
| SGP41 (VOC/NOx raw) | Tối đa 42 lần | Đo sau mỗi 10 mẫu hợp lệ SHT31/INA226 | Cặp raw gần nhất đọc thành công |

Các bộ đếm phụ dừng ở 42, còn cửa sổ đo chính dừng khi đạt 423 mẫu SHT31/INA226 hoặc khi chạm giới hạn lỗi/thời gian. Với nhịp cảm biến bình thường, cửa sổ chính khoảng 84,6 giây; PMS/ZE07 thường cần khoảng 42 giây nếu mỗi sensor phát một frame mỗi giây. Nếu sensor phát chậm, UART lỗi hoặc frame/checksum không hợp lệ, firmware ghi số mẫu thực thu ở log `[AUX]`; số thực thu có thể dưới 42. Trạng thái `emer` hiện vẫn phản ánh thiếu mẫu chính SHT31/INA226, không phản ánh thiếu mẫu phụ.

## Timestamp mẫu

Firmware lưu timestamp RTC dạng giây cho từng cặp mẫu SHT31/INA226, từng lần đo SGP41 thành công, từng frame PMS/ZE07 và từng lần đọc DPS310 hợp lệ. Timestamp mẫu được ước tính bằng giờ RTC khi thức dậy cộng thời gian `millis()` đã trôi qua; log debug có dạng:

```text
[SAMPLE_TS] PMS,1,081032
[SAMPLE_TS] ZE07,1,081033
[SAMPLE_TS] DPS310,1,081032
[SAMPLE_TS] SHT31+INA226,1,081031
[SAMPLE_TS] SGP41,1,081033
```

RTC chỉ có độ phân giải một giây, nên timestamp mẫu cũng chỉ chính xác đến giây. SHT31 và INA226 được đọc liên tiếp trong cùng một vòng, nên dùng chung timestamp sau lần đọc cặp. Log timestamp dùng `DBG`; cấu hình hiện tại ánh xạ `DBG` sang `NullSerial`, vì vậy cần bật cổng debug ở đầu `Node.cpp` để xem các dòng này.

Gói LoRa A/B hiện vẫn truyền **một giá trị trung bình/tổng hợp cho mỗi cảm biến và timestamp chu kỳ thức dậy**, không truyền toàn bộ 42 giá trị và timestamp của chúng. Gói A/B hiện có giới hạn độ dài LoRa; muốn chuyển đủ 42 cặp giá trị-thời gian lên server cần thiết kế thêm các gói riêng và cập nhật parser phía nhận.

## Các chỉnh sửa chính

- Thêm `TARGET_AUX_SAMPLES = 42`.
- Thu 42 frame PMS và 42 frame ZE07 mới; loại bỏ việc xả UART ZE07 trong vòng đo.
- Thu 423 event DPS310 hợp lệ, rồi tính trung bình cho trường áp suất.
- Ghi timestamp `HHMMSS` từng mẫu phụ vào log debug; ghi số mẫu thực tế của PMS/CO/DPS310.
- Chu kỳ RTC vẫn 300 giây (5 phút); pha scan INA vẫn 30 giây.
