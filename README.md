![Plugins for Wavely](WavelyConfig/images/cover.jpg)

# Wavely plugins

<a href="https://github.com/KirnoNTX/WavelyPlugins/fork"><img src="WavelyConfig/images/button.png" alt="Create my own plugin" height="44"></a>

Your fork comes with the plugins of this repository. You can delete them from it without any problem: nothing depends on them, and the originals stay here.

[Wavely](https://wavely.art) is a music player for Windows: Tidal, YouTube and your own files in one app, with synced lyrics, and Waves to listen together.

Plugins change it the way you want: a button, a page, another look, another player, your own radio, an effect on the sound, an integration. This repository contains some, in the [`plugins`](plugins) folder.

[Install a plugin](#install-a-plugin) · [Make your own](#make-your-own) · [Full guide](WavelyConfig/GUIDE.md)

## Install a plugin

![The Plugins page of Wavely, with a link pasted in the field at the top](WavelyConfig/images/install.jpg)

In Wavely, open **Plugins** in the sidebar. If it isn't there, update Wavely.

- **From the list**: press **Install**.
- **From a link**: paste it in the field at the top, then press **Add**.
  - The link of a repository, like `https://github.com/someone/their-plugins`: you choose which plugins to take.
  - The link of a plugin's `install.md` file, as GitHub shows it: this plugin installs directly.

The same page turns a plugin on or off, opens its settings, updates it and removes it.

> [!WARNING]
> A plugin is code that runs inside Wavely, and it can act with your account. Wavely shows what it asks for and warns you about repositories it doesn't know, but that is not a wall. Only install plugins from people you trust.

If a plugin breaks the window, press **Ctrl+K** and run **Turn off all plugins**.

## Make your own

![A few lines of code, and the button they add to the player](WavelyConfig/images/create.jpg)

You need a folder and a text editor. There is nothing to build.

```
README.md         this page
WavelyConfig/     the guide, and autocompletion for your editor
plugins/
  MyPlugin/
    plugin.json   required
    index.js      its code  ┐ one of the two,
    style.css     its look  ┘ or both
    install.md    what it does, and the link people paste
    icon.svg      or icon.png, square, 48 KB at most
```

**1.** Press [**Create my own plugin**](https://github.com/KirnoNTX/WavelyPlugins/fork): GitHub offers you a fork of this repository, press **Create fork**. The plugins in `plugins` come with it: delete them safely, or keep one to start from. `README.md` and `WavelyConfig` are the same in every repository: nothing to change in them.

**2.** Describe your plugin in `plugins/MyPlugin/plugin.json`:

```json
{
  "name": "MyPlugin",
  "description": "Says what is playing.",
  "version": "1.0.0",
  "author": "You",
  "wavely": "1.3.8",
  "permissions": []
}
```

`wavely` is the oldest version it works with. `name`, `wavely` and `permissions` are optional.

**3.** Write `index.js`, next to it:

```js
/** @param {import('../../WavelyConfig/wavely').Wavely} wavely */
export default function ({ ui, player }) {
  ui.addButton({
    where: 'player',
    icon: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    label: 'What is playing?',
    onClick: () => ui.toast(player.now().track?.title ?? 'Nothing')
  })
}
```

Everything you add goes away by itself when the plugin is turned off.

**4.** Try it: in Wavely, **Plugins › Add a folder**, and choose your plugin or your whole repository. It reloads each time you save.

**5.** Share it: push to a public GitHub repository, and give its link. For an update, raise `version`: Wavely then offers it to everyone who has the plugin.

### Go further

- [`GUIDE.md`](WavelyConfig/GUIDE.md): what a plugin can change (almost everything), permissions, themes and limits.
- [`wavely.d.ts`](WavelyConfig/wavely.d.ts): everything you can call, with a comment for each.
