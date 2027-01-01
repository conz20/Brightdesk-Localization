# How the converted lists are made

German, Spanish, Turkish, Greek, Hebrew and Danish are converted with Chromium's `convert_dict`, which Ubuntu 24.04 has as
`/usr/lib/qt6/libexec/qwebengine_convert_dict` in the package `qt6-webengine-dev-tools` (6.4.2 was used):

```bash
qwebengine_convert_dict de_DE.dic de-DE-3-0.bdic
```

The Danish list has grammar notes after its words, such as `al:`, which the format cannot hold. They are left out first:

```bash
sed -E 's/[ \t]+[a-z]{2}:.*$//' da_DK.dic
```

`more-languages.json` has the SHA-256 of every result. The other seven lists are the files Electron publishes.

Czech, Indonesian, Korean, Norwegian, Polish, Brazilian Portuguese, Slovak, Ukrainian and Vietnamese are converted the same
way from the packages of Ubuntu 24.04 that `more-languages.json` names. The converter cannot read the `IGNORE` line of the
Ukrainian rules, so it is left out first:

```bash
sed '/^IGNORE/d' uk_UA.aff
```
