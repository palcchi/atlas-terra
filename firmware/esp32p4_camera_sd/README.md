# Atlas stationary camera probe

Target the ESP32-P4-Function-EV-Board v1.5 series with its matching SC2336 CSI camera and a formatted, removable microSD. This independent bring-up image uses the evaluation board's GPIO and supply configuration. The custom Atlas mainboard camera connector, flex and sensor power remain open.

The program requests RGB565, dequeues three frames, encodes the third with the P4 JPEG unit and saves it as an unused /ATLAS/IMGnnnnn.JPG. Mount failure stops capture. Startup formatting and format-on-failure are compile-time errors. The JPEG writer preserves partial TMP files left by interrupted captures. The current diagnostic acquires one image per boot. A stalled sensor can block frame dequeue.

Use ESP-IDF release-v5.5 and clone espressif/esp-video-components at 595d71c4fbfd948a2555074e1c9b79a032bd2a00. Set ATLAS_ESP_VIDEO to that checkout, then run the following here:

    idf.py set-target esp32p4
    idf.py build
    idf.py -p PORT flash monitor

On the matching board, compare the logged frame dimensions and byte count to the decoded SD image, then capture again after reboot and verify that the first image remains intact. Repeat with the card absent and with a full test card. Record the development-board and sensor assembly revisions. The build artifact is for the evaluation board only.

References: [Evaluation board](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32p4/esp32-p4-function-ev-board/user_guide.html), [Espressif video stack](https://github.com/espressif/esp-video-components/tree/595d71c4fbfd948a2555074e1c9b79a032bd2a00), [Espressif camera subboard PCB drawing](https://dl.espressif.com/dl/schematics/esp32-p4-function-ev-board-camera-subboard-pcb-layout.pdf).
