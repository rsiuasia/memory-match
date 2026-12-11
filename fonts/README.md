# Fonts

Bundled so the game works offline. All three are under the SIL Open Font License 1.1
(see the OFL-*.txt files). They are subsets of the originals from the Google Fonts repository,
made with `tools/subset-fonts.py`, which keeps only the characters the game uses.

| File | Font | Used for |
|---|---|---|
| `fredoka.woff2` | Fredoka | English, numbers |
| `huninn.woff2` | jf open 粉圓 (Huninn) by justfont | 中文 |
| `mplus-rounded.woff2` | M PLUS Rounded 1c (Bold) | 日本語 |

If you add words with new Chinese or Japanese characters to a pack, run the subset script
again (see the main README), or the new characters will show in the iPad's own rounded font.
