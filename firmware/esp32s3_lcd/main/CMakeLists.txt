idf_component_register(
  SRCS "main.c" "../../core/atlas_input.c" "../../core/atlas_encoder.c" "../../display/atlas_display.c"
  INCLUDE_DIRS "../../core" "../../display"
  REQUIRES esp_lcd esp_timer esp_driver_gpio esp_driver_spi
)
