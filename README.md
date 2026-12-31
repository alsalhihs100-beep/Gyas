# جرّب AI 2.0
محرّر قياسات وتجربة قصّات محلي لأندرويد. السحب يدوّر المجسّم والتكبير بإصبعين. حفظ الملف على الجهاز يشمل المقاسات واللون والقصّة. تبقى عينة الصورة في الجلسة فقط. المعاينة تقريبية.

The offline renderer uses two posed meshes derived from the CC0 MakeHuman hm08 [base](https://github.com/makehumancommunity/mpfb2/blob/master/src/mpfb/data/3dobjs/base.obj) and [adult targets](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data/targets/macrodetails). Each source asset carries a CC0 notice. The cover is AI-generated. The renderer projects indexed triangles with a depth buffer and interpolated vertex lighting. It is not a garment fit simulation.

Run node check.js to exercise the controls and legacy profile migration. To preview the UI open index.html. The optional preview.js script writes a 1200x810 raw RGB reference render.

Build with Python 3 and cryptography. Place the private signing.p12 locally and set JARREB_PASSWORD in the environment. Run python build.py. For verification place the previous JarrebAI-1.1.apk beside the new build and run python verify.py. Never commit signing material. Keep the package identifier and certificate and increase versionCode for updates.
