idf_component_register(SRCS "capture.c" "../../storage/atlas_photo.c"
                       INCLUDE_DIRS "../../storage"
                       REQUIRES example_video_common esp_video esp_driver_gpio)
