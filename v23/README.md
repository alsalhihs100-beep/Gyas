# جرّب AI 23.0

يضم هذا المجلد غرفة القياس بالمجسم المبسط، وسجلًا محليًا لكل اسم، وأفتارات ثلاثية الأبعاد، وخمسة فساتين للمعاينة على الشخصية النسائية في وضع الثبات. التشكيل تقريبي، والوزن للسجل فقط. لا يستخرج التطبيق باترونًا من صورة، ولا يحاكي فيزياء القماش.

## Build

From this directory with Python 3.11+, install cryptography and Pillow. Run `python prepare.py` to verify and pack Grab3D man-in-t-shirt and woman-base-character GLBs (standard and rigged) and Three.js r146 (MIT notice in LICENSE). Downloads are pinned by SHA-256. Keep the repository root mesh.js and icon.png in place.

For a release, supply JARREB_KEY (external PKCS12 file path) and JARREB_PASSWORD via a private environment. Run `python build.py` then `python verify.py`. The release certificate fingerprint is pinned in release.sha256. For an independent build use your own certificate and its SHA-256 fingerprint locally. That build cannot update the official APK.

For browser checks install Playwright and Chromium, then run `python check.py` on Linux. Set CHROMIUM to override the browser executable. The test uses an isolated browser context with sample profiles.
