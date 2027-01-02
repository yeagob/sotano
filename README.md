# The Roots

![Umbral, the illustrated cover of The Roots: three voxel doorways and a turquoise relic on a stone altar](public/the-roots-cover.jpg)

**A free, open-source first-person voxel roguelite about personal growth.** Descend through the layers of your own mind. Break apart walls and use their blocks to build another way through. Face projections of patterns like doubt, and find practices that change what you can do on each run.

**[Play in your browser](https://theroots.localplayer.dev/)** · [Jugar en castellano](https://theroots.localplayer.dev/?lang=es) · [Press / Prensa](docs/press/README.md) · [Contribute](CONTRIBUTING.md)

No installation. Play with keyboard and mouse, a gamepad, or landscape touch controls. Available in English and Spanish.

## What you do

- **Reshape the dungeon.** Break, carry and place blocks. The materials that closed off one route can help you make another.
- **Choose how to meet a projection.** You can break it apart or use positive intentions to turn it into an ally. A projection is a pattern given shape, not a person or a diagnosis.
- **Build a different run.** The practices you find change how you move, fight or interact with the world. The rooms and rewards vary with the run's seed.

![Actual gameplay: a locked door in an early dungeon room, with the player holding a block](docs/art/img/readme/circle.png)

## Why it exists

Santiago Dopazo wanted to share what he had learned about personal growth. Instead of explaining it in a book, he made a world people could explore and change for themselves. That is why the ideas are part of what you do: a wall you once needed can now be in your way, and breaking it gives you something to build with. The game makes no claim to be therapy; it gives you room to experiment.

> I still don't know whether The Roots is a game hiding a meditation app or a meditation app disguised as a game. If just one person starts meditating because of a game I made, it will already have been worth it.

Read [Santiago's reflection on intention, friendship and meditation](docs/CREATOR-NOTE.md) (English and Spanish).

## Making friends makes you stronger

You can act with positive or negative intentions, just as in life. Destruction can open a path, but friendship opens possibilities that a destroyed opponent never can. Turning projections into allies lets them fight beside you; positive intentions can heal those allies. As you progress, especially in the late game, the design makes positive intentions and friendship a greater source of strength than making enemies.

The game draws on **Minecraft** for its voxel world, **The Binding of Isaac** for its runs and item synergies, **Noita** for emergent interactions and hidden discoveries, and **Undertale** as a strong inspiration for making friends rather than enemies. See [Friendship and the power of intention](docs/design/built/story/FRIENDSHIP-AND-INTENTION.md) for the design and existing mechanics (contains spoilers).

## AI and why the source is open

I developed The Roots with help from several AI models from Anthropic and OpenAI. I opened the source because I want people to be able to playtest, translate, make art, write code, or bring their own ideas to the project. But it's also a matter of principle for me: I believe projects built with the help of AI should be open source.

AI helped me make this game. By sharing the source, I want to give something back: code that people can learn from and build on, and that can also help improve AI. The more we share what we make with these tools, the more we can do with them together.

Santiago Dopazo, creator of The Roots

## Build and contribute

The Roots is developed in the open. Playtesting, translations, design, writing, art, sound and code are welcome. Read [Contributing](CONTRIBUTING.md) and open pull requests against `develop` using [GitFlow](docs/process/GITFLOW.md).

Requires Node.js 20 or later:

```sh
git clone https://github.com/yeagob/sotano.git
cd sotano
npm install
npm run dev
```

Open [localhost:5174](http://localhost:5174). Run `npm run typecheck` and `npm test` before submitting a change; `npm run build` builds into `dist/`.

## More

| Looking for | Start here |
|---|---|
| Controls | [Keyboard and mouse, gamepad and touch](docs/architecture/input/README.md) |
| Project documentation | [Docs index](docs/README.md) |
| Debug, testing and sandbox | [Architecture overview](docs/architecture/OVERVIEW.md#debug-console) and [Sandbox](docs/architecture/SANDBOX.md) |
| Design, world, practices and lore **(spoilers)** | [Design index](docs/design/README.md) and [lore index](docs/lore/README.md) |
| Development plans and released changes | [Research and roadmap](docs/research/README.md), [issues](https://github.com/yeagob/sotano/issues) and [changelog](CHANGELOG.md) |
| Press and approved key art | [Bilingual press kit](docs/press/README.md) |
| Support | [Buy me a coffee](https://buymeacoffee.com/yeagob) |

Created by [Santiago Dopazo](https://github.com/yeagob). Released under the [GNU GPL v3](LICENSE); see the project's [license notes](docs/LICENSE.md) for scope.
