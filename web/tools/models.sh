#!/bin/sh
# نماذج الصوت تُنزَّل وقت البناء من إصداراتها الرسمية، فلا تدخل المستودع
set -e
R=https://github.com/k2-fsa/sherpa-onnx/releases/download; V=api/voice/m; H=api/hear/m
if [ ! -f $V/voice.bin ]; then mkdir -p $V; curl -fsSL $R/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2 -o /tmp/v.tbz; python3 -c "import tarfile;tarfile.open('/tmp/v.tbz').extractall('/tmp/v')"; cp /tmp/v/*/*.onnx /tmp/v/*/*.bin /tmp/v/*/tts.json /tmp/v/*/LICENSE $V; fi
if [ ! -f $V/encoder.onnx ]; then curl -fsSL https://github.com/abjadai/catt/releases/download/v2/eo_model_onnx.zip -o /tmp/c.zip; python3 -c "import zipfile;zipfile.ZipFile('/tmp/c.zip').extractall('/tmp/c')"; find /tmp/c -name '*.onnx' -exec cp {} $V \;; fi
if [ ! -f $H/model.int8.onnx ]; then mkdir -p $H; curl -fsSL $R/asr-models/sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12.tar.bz2 -o /tmp/h.tbz; python3 -c "import tarfile;tarfile.open('/tmp/h.tbz').extractall('/tmp/h')"; cp /tmp/h/*/model.int8.onnx /tmp/h/*/tokens.txt /tmp/h/*/LICENSE $H; fi
du -sh $V $H
