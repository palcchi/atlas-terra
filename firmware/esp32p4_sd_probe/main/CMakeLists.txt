idf_component_register(SRCS "main.c" "../../storage/atlas_wav.c" INCLUDE_DIRS "." "../../storage" PRIV_REQUIRES fatfs sdmmc esp_driver_sdmmc esp_driver_sdspi esp_hw_support log)
