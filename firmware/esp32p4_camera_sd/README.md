# Atlas camera shutter on ESP32-P4

This image targets the ESP32-P4-Function-EV-Board v1.5.2 with its matching SC2336 CSI camera and a preformatted FAT microSD card. It uses the board's BOOT switch on GPIO35 as the shutter after startup. Press BOOT when the monitor reports `Ready` and release it before the next shot. BOOT retains its normal role during reset.

Each accepted press starts a single shot. Firmware mounts the card, starts the RGB565 stream, discards the first two frames and encodes the third with the P4 JPEG unit. It saves to the next unused `/ATLAS/IMGnnnnn.JPG`. The driver limits each frame dequeue to two seconds. The firmware closes the camera and unmounts the card after each attempt, then waits for another press. Missed presses during a capture are discarded. Startup formatting and format-on-failure are compile-time errors. Existing JPEGs and partial TMP files from interrupted captures are preserved.

If the camera cannot close or the card cannot unmount, the monitor reports that the shutter stopped and waits for a board reset.

The custom Atlas mainboard camera connector, flex and sensor power remain open.

Use ESP-IDF release-v5.5 and clone espressif/esp-video-components at 595d71c4fbfd948a2555074e1c9b79a032bd2a00. Set ATLAS_ESP_VIDEO to that checkout, then run the following here with the project defaults. The image selects the v1.x ESP32-P4 used on the v1.5.2 board. The ESP32-P4X on the v1.6 board requires a separate build and hardware check.

    idf.py set-target esp32p4
    idf.py build
    idf.py -p PORT flash monitor

## Hardware acceptance

Record the board and sensor revisions, firmware commit and serial log.

1. Boot and wait for `Ready`. Confirm that boot alone writes no JPEG.
2. Take ten distinct shots without rebooting. Hold BOOT through one capture and release it after the save. Verify one distinct JPEG per press, decodable images, and a match between each logged size and the saved file.
3. Reboot and capture once more. Verify the earlier JPEGs still match their original checksums.
4. Try without a card, with a full test card, and with an `ATLAS` file in place of the directory. Each failure should return to `Ready` and preserve existing files. Swap cards between attempts after `Ready`.
5. Boot with the camera disconnected to exercise initialization failure. A sensor that stalls after its stream starts should log a dequeue error and return to `Ready` after cleanup.

References are the [evaluation board guide](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32p4/esp32-p4-function-ev-board/user_guide.html), [board schematic](https://dl.espressif.com/dl/schematics/esp32-p4-function-ev-board-schematics.pdf), and [pinned Espressif video stack](https://github.com/espressif/esp-video-components/tree/595d71c4fbfd948a2555074e1c9b79a032bd2a00).
