# Control palette alignment

- Base: f7a1bea47e30ae31d1fd3dc6382388e2a0010293
- Implemented: shared control palette, filled button states, divided select arrows, popup styling, locale-aware calendar order and year labels. No product or date arithmetic changes.
- Verification: focused regression assertions updated; local typecheck, browser and Pages verification not yet executed in this chat. Check automatic fast gate and full gallery, especially real iOS and high-contrast mode, before marking complete.
- Default borders match TimeAtlas and intentionally fall below 3:1. Higher-contrast preference retains the previous boundary colors; preserve danger and focus behavior.
