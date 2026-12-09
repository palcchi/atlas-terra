idf_component_register(SRCS "main.c" "../../core/atlas_input.c" "../../display/atlas_display.c"
 INCLUDE_DIRS "../../core" "../../display"
 PRIV_REQUIRES esp_psram esp_timer heap freertos log)
