# Snake - A Classic Arcade Game

[![Play on itch.io](https://img.shields.io/badge/Play%20on%20itch.io-FA5C5C?style=for-the-badge&logo=itchdotio&logoColor=white)](https://miftahalfian.itch.io/snake)

Eat apples, grow longer, and beat your high score!

Enjoy a simple and addictive take on the classic Snake game. Every apple you eat makes your snake longer and faster. Plan your moves carefully, avoid hitting the walls, and don't bite your own tail!

**How long can you survive?**

## 🍎 Features

- Classic Snake gameplay with a modern look
- Smooth movement and cute animations
- Increasing speed with every apple
- Personal best score tracking
- Playable on both desktop and mobile

## Video

[![Watch Snake on YouTube](https://img.youtube.com/vi/aEugwUFStQ8/hqdefault.jpg)](https://www.youtube.com/watch?v=aEugwUFStQ8)

[▶ Watch on YouTube](https://www.youtube.com/watch?v=aEugwUFStQ8)

## How to Play

The snake starts facing right. Choose right, up, or down to start moving.

- **Keyboard** — Use the arrow keys ← ↑ → ↓ to steer.
- **Mobile** — Swipe in the direction you want to go.

You can't reverse direction in a single move. If you're moving right and want to go left, turn up or down first.

Each apple earns you **1 point** and increases the snake's speed by 5% of its starting speed.

If you hit a wall or run into your own body, select **Replay** to try again. Your device or browser saves your high score locally.

## Running the Project

Snake is built with **Cocos Creator 3.8.0** and **TypeScript**.

1. Clone the repository.

   ```sh
   git clone https://github.com/miftahalfian/Snake.git
   ```

2. Open Cocos Dashboard, select **Import**, and choose the `Snake` folder containing `package.json`.
3. Open the project in Cocos Creator 3.8.0.
4. In the **Assets** panel, open [Game.scene](assets/scenes/Game.scene), then click **Play** to preview the game.

[Game.ts](assets/scripts/Game.ts) handles movement, collision detection, and scoring. To adjust the starting speed, select the node with the `Game` component in the scene and change `initialSpeed` in the **Inspector**.
