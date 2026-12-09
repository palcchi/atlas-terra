idf_component_register(
  SRCS "main.c" "../../storage/atlas_photo.c"
  INCLUDE_DIRS "../../storage"
  REQUIRES esp_driver_spi esp_driver_sdspi fatfs
)
