# Atlas P4 M15 bring-up

ESP-IDF 5.5 target esp32p4. Reuses the actual existing Atlas input state machine and 280 x 240 RGB565 radial-menu renderer; allocates one 134400-byte PSRAM framebuffer and checks home vs menu output. Logs elapsed CPU rendering time for 120 frames **only on real hardware**. No physical LCD, camera, storage or GPIO initialization. No claimed measured FPS.

Build: idf.py set-target esp32p4 && idf.py build

The S3 firmware is preserved. P4 pinout, 32 MB PSRAM SKU, flash configuration, SDMMC socket/pins, display and camera interfaces, wireless companion, battery and PMIC must be validated before flashing any custom PCB. C6 provides BLE, not Bluetooth Classic A2DP; wired speaker first, wireless audio requires a separately verified implementation. No SIM. Removable microSD remains mandatory.
