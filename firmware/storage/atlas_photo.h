#ifndef ATLAS_PHOTO_H
#define ATLAS_PHOTO_H
#include <stddef.h>
#include <stdint.h>
/* Single-task JPEG persistence on a mounted FAT/POSIX filesystem.
 * Succeeds when data was written/closed/renamed, NOT a guarantee of
 * power-loss safety or a fully decodable JPEG bitstream.
 * Directory must already exist. out_path optional.
 */
#define ATLAS_MAX_JPEG_BYTES (3u * 1024u * 1024u)
int atlas_photo_save(const char *directory, const uint8_t *jpeg, size_t length,
                     char *out_path, size_t out_capacity);
#endif
