#include "atlas_wav.h"
#include <assert.h>

int main(void) {
    const unsigned char sample[] = {
      'R','I','F','F',50,0,0,0,'W','A','V','E',
      'J','U','N','K',1,0,0,0,42,0,
      'f','m','t',' ',16,0,0,0,1,0,1,0,0x80,0xbb,0,0,0,0x77,1,0,2,0,16,0,
      'd','a','t','a',4,0,0,0,0xab,0,0,0,
    };
    FILE *file = tmpfile();
    assert(file);
    assert(fwrite(sample, 1, sizeof(sample), file) == sizeof(sample));
    atlas_wav_format format;
    assert(atlas_wav_open(file, &format));
    assert(format.channels == 1 && format.rate == 48000 && format.frames == 2);
    assert(fgetc(file) == 0xab);
    rewind(file);
    assert(fseek(file, 50, SEEK_SET) == 0 && fputc(32, file) != EOF);
    assert(!atlas_wav_open(file, &format));
    fclose(file);
}
