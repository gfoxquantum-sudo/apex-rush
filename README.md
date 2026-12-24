# 極限彎道 Apex Rush

在瀏覽器裡玩的 3D 擬真賽車遊戲。輪胎、懸吊、空氣阻力、煞車溫度和碰撞都用物理算出來。

A 3D racing simulator that runs in the browser. Tyres, suspension, drag, brake heat and crash damage are all calculated with real physics.

![Apex Rush](screenshot.jpg)

## 內容 Features

- 8 條賽道、2 條公路，20 輛手感各不相同的車，最多 9 位各有個性的電腦對手 / 8 circuits, 2 highways, 20 cars that each drive differently, up to 9 AI drivers with their own styles
- 快速比賽、錦標賽、公路飆車、計時賽、甩尾挑戰、自由駕駛 / Quick race, championship, highway traffic, time trial, drift trial, free drive
- 重播、拍照模式、倒轉、即時圈速差與幽靈車 / Replay, photo mode, rewind, live lap delta and saved ghosts
- 撞擊會凹陷、掉零件，車速和操控跟著變 / Crashes bend panels and break parts, and the car drives accordingly
- 進站換胎加油、路邊修胎、安全車 / Pit stops, roadside tyre changes, safety car
- 改裝零件與調校、天氣、日夜 / Part upgrades and tuning, weather, day and night
- 中英文介面，英文無線電與播報 / Chinese and English interface, English radio and commentary

## 開始玩 Run it

需要網路（會載入 three.js 和字型）和支援 WebGL2 的瀏覽器。
Needs an internet connection (three.js and fonts load from a CDN) and a browser with WebGL2.

在專案資料夾執行，然後開啟 http://localhost:8000 ：
In the project folder run this, then open http://localhost:8000 :

```bash
python3 -m http.server 8000
```

## 操作 Controls

| 按鍵 Key | 功能 Action |
| --- | --- |
| W / ↑ | 油門 Throttle |
| S / ↓ | 煞車、倒車 Brake, reverse |
| A D / ← → | 轉向 Steer |
| Space | 手煞車 Handbrake |
| E / Q | 升檔、降檔 Shift up, down |
| C | 換視角 Change camera |
| T | 進站 Pit stop |
| G | 路邊修胎 Fix a flat tyre |
| X | 車況 Car condition |
| L | 中英切換 Switch language |
| R | 回到賽道 Back to track |
| Z | 倒轉 5 秒 Rewind 5 seconds |
| Esc | 暫停 Pause |

手機有觸控按鈕，也支援手把。Touch buttons on phones; gamepads work too.

車庫裡拖曳可以轉動車子，滾輪或兩指可以縮放。Drag to turn the car in the garage; scroll or pinch to zoom.

### 手機當方向盤 Phone as a steering wheel

在電腦的主選單按「手機方向盤」，用手機掃 QR 碼，按「開始」並允許動作感測，把手機橫著拿就能轉向。油門和煞車在右手拇指。撞車、壓路緣、開上草地、打滑、換檔時手機會震動，強弱可以調；iPhone 的瀏覽器不支援完整震動，只有輕觸感（新版 iOS 可能沒有）和畫面抖動。兩台裝置都要能上網；連線透過 PeerJS 的公開伺服器配對，之後手機和電腦盡量直接互傳。

On the computer, choose Phone wheel in the main menu. Scan the QR code, tap Start, allow motion access and hold the phone sideways. The phone vibrates on crashes, kerbs, grass, slides and gear changes, with adjustable strength. iPhone browsers have no full vibration, so they get light taps where iOS allows them, plus a shaking wheel on screen. Both devices need internet access. PeerJS's public server pairs them; the control data then goes directly between the two devices whenever the network allows it.

## 測試 Tests (macOS)

```bash
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc
$JSC physics.js track.js test-physics.js
$JSC physics.js track.js ai.js test-ai.js
$JSC physics.js track.js ai.js pit.js test-pit.js -- forest 6 3
```

其他測試的指令寫在各檔案開頭。The other test files list their command at the top.

## 素材來源 Credits

見 [NOTICE.md](NOTICE.md)。遊戲裡的車名、車隊和贊助商都是虛構的。
See [NOTICE.md](NOTICE.md). All car, team and sponsor names are fictional.
