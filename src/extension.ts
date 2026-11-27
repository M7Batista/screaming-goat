
import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

class GoatViewProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'screamingGoat.goatView';

  constructor(private readonly extensionUri: vscode.Uri) {}

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this.extensionUri, 'media')
      ]
    };

    webviewView.webview.html = this.getHtml(webviewView.webview);
  }

  private getHtml(webview: vscode.Webview): string {
    const mediaUri = (file: string) =>
      webview.asWebviewUri(
        vscode.Uri.joinPath(this.extensionUri, 'media', file)
      );

    const idleSheet = mediaUri('animations/goat_idle.png');
    const screamSheet = mediaUri('animations/goat_scream.png');

    const audioFolder = path.join(
      this.extensionUri.fsPath,
      'media',
      'audio'
    );

    const audioFiles = fs.existsSync(audioFolder)
      ? fs.readdirSync(audioFolder)
          .filter(file => /\.(wav|mp3|ogg)$/i.test(file))
          .sort()
      : [];

    const soundUris = audioFiles.map(file =>
      webview.asWebviewUri(
        vscode.Uri.joinPath(
          this.extensionUri,
          'media',
          'audio',
          file
        )
      ).toString()
    );

    const nonce = getNonce();

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <meta
    http-equiv="Content-Security-Policy"
    content="default-src 'none'; img-src ${webview.cspSource} data:; media-src ${webview.cspSource}; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';"
  >

  <title>Screaming Goat</title>

  <style>
    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      padding: 18px 12px;
      color: var(--vscode-foreground);
      background: var(--vscode-sideBar-background);
      font-family: var(--vscode-font-family);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }

    .title {
      font-size: 16px;
      font-weight: 600;
    }

    .hint {
      opacity: .75;
      text-align: center;
      font-size: 12px;
    }

    .goat-button {
      width: min(100%, 260px);
      aspect-ratio: 1 / 1;
      padding: 0;
      border: 0;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .goat-button:focus-visible {
      outline: 2px solid var(--vscode-focusBorder);
      outline-offset: 4px;
      border-radius: 8px;
    }

    #goat {
      width: 100%;
      height: 100%;
      background-repeat: no-repeat;
      background-size: 400% 200%;
      image-rendering: pixelated;
      user-select: none;
      -webkit-user-drag: none;
    }

    .goat-button:active {
      transform: scale(.97);
    }

    .controls {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      justify-content: center;
    }

    button.small {
      color: var(--vscode-button-foreground);
      background: var(--vscode-button-background);
      border: 0;
      border-radius: 4px;
      padding: 5px 10px;
      cursor: pointer;
    }

    button.small:hover {
      background: var(--vscode-button-hoverBackground);
    }

    label {
      font-size: 12px;
      display: flex;
      gap: 6px;
      align-items: center;
    }

    input[type=range] {
      width: 100px;
    }

    #status {
      min-height: 16px;
      font-size: 12px;
      opacity: .8;
      text-align: center;
    }
  </style>
</head>

<body>
  <div class="title">Screaming Goat</div>

  <div class="hint">
    Click the goat when coding gets stressful.
  </div>

  <button
    class="goat-button"
    id="goatButton"
    title="Click to scream"
    aria-label="Make the goat scream"
  >
    <div id="goat" role="img" aria-label="Pixel-art goat"></div>
  </button>

  <div class="controls">
    <label for="volume">Volume</label>

    <input
      id="volume"
      type="range"
      min="0"
      max="100"
      value="70"
    >

    <button class="small" id="muteButton">Mute</button>
  </div>

  <div id="status" aria-live="polite">
    Ready to scream.
  </div>

  <script nonce="${nonce}">
    const goat = document.getElementById('goat');
    const clickButton = document.getElementById('goatButton');
    const statusText = document.getElementById('status');
    const volumeSlider = document.getElementById('volume');
    const muteButton = document.getElementById('muteButton');

    const idleSheet = ${JSON.stringify(idleSheet.toString())};
    const screamSheet = ${JSON.stringify(screamSheet.toString())};

    // Sprite sheet Idle: 8 frames, 4 columns x 2 rows.
    // Each frame has its own display duration.
    const idleFrames = [
      { row: 0, col: 0, duration: 250 },
      { row: 0, col: 1, duration: 250 },
      { row: 0, col: 2, duration: 250 },
      { row: 0, col: 3, duration: 1500 },

      { row: 1, col: 0, duration: 250 },
      { row: 1, col: 1, duration: 250 },
      { row: 1, col: 2, duration: 250 },
      { row: 1, col: 3, duration: 1200 }
    ];

    // Sprite sheet Scream: 8 frames, 4 columns x 2 rows.
    const screamFrames = [
      { row: 0, col: 0, duration: 160 },
      { row: 0, col: 1, duration: 160 },
      { row: 0, col: 2, duration: 180 },
      { row: 0, col: 3, duration: 180 },

      { row: 1, col: 0, duration: 200 },
      { row: 1, col: 1, duration: 180 },
      { row: 1, col: 2, duration: 180 },
      { row: 1, col: 3, duration: 350 }
    ];

    const sounds = ${JSON.stringify(soundUris)};

    let animationTimer = null;
    let idleIndex = 0;
    let lastSoundIndex = -1;
    let currentAudio = null;
    let isMuted = false;
    let isScreaming = false;

    // Displays a frame from a 4x2 sprite sheet.
    function showFrame(sheet, frame) {
      goat.style.backgroundImage = 'url(' + sheet + ')';

      const x = (frame.col / 3) * 100;
      const y = frame.row * 100;

      goat.style.backgroundPosition =
        x + '% ' + y + '%';
    }

    function stopAnimationTimer() {
      if (animationTimer !== null) {
        clearTimeout(animationTimer);
      }

      animationTimer = null;
    }

    // Idle animation: loops indefinitely.
    function playIdleFrame() {
      if (isScreaming) {
        return;
      }

      const frame = idleFrames[idleIndex];

      showFrame(idleSheet, frame);

      animationTimer = setTimeout(() => {
        idleIndex = (idleIndex + 1) % idleFrames.length;
        playIdleFrame();
      }, frame.duration);
    }

    // Scream animation: plays once, then returns to Idle.
    function playScreamAnimation(index = 0) {
      if (index >= screamFrames.length) {
        isScreaming = false;
        idleIndex = 0;

        playIdleFrame();

        statusText.textContent = 'Ready to scream again.';
        return;
      }

      const frame = screamFrames[index];

      showFrame(screamSheet, frame);

      animationTimer = setTimeout(() => {
        playScreamAnimation(index + 1);
      }, frame.duration);
    }

    // Selects a random sound without repeating the previous one,
    // whenever more than one sound is available.
    function chooseRandomSound() {
      if (sounds.length === 0) {
        return null;
      }

      if (sounds.length === 1) {
        lastSoundIndex = 0;
        return sounds[0];
      }

      const choices = sounds
        .map((_, index) => index)
        .filter(index => index !== lastSoundIndex);

      const chosenIndex =
        choices[Math.floor(Math.random() * choices.length)];

      lastSoundIndex = chosenIndex;

      return sounds[chosenIndex];
    }

    function playGoatScream() {
      if (sounds.length === 0) {
        statusText.textContent =
          'Add audio files to media/audio first.';
        return;
      }

      // Stop any previous scream audio.
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
      }

      const selectedSound = chooseRandomSound();

      if (selectedSound) {
        currentAudio = new Audio(selectedSound);

        currentAudio.volume = isMuted
          ? 0
          : Number(volumeSlider.value) / 100;

        currentAudio.play().catch(() => {
          statusText.textContent =
            'Could not play sound. Check audio files.';
        });
      }

      // Stop the current animation and start the scream.
      stopAnimationTimer();

      isScreaming = true;
      statusText.textContent = 'BAAAAA!';

      playScreamAnimation(0);
    }

    // Start the Idle animation when the Webview opens.
    playIdleFrame();

    clickButton.addEventListener('click', playGoatScream);

    // Volume control.
    volumeSlider.addEventListener('input', () => {
      if (currentAudio && !isMuted) {
        currentAudio.volume =
          Number(volumeSlider.value) / 100;
      }
    });

    // Mute / Unmute.
    muteButton.addEventListener('click', () => {
      isMuted = !isMuted;

      muteButton.textContent = isMuted
        ? 'Unmute'
        : 'Mute';

      if (currentAudio) {
        currentAudio.volume = isMuted
          ? 0
          : Number(volumeSlider.value) / 100;
      }
    });
  </script>
</body>
</html>`;
  }
}

export function activate(context: vscode.ExtensionContext): void {
  const provider = new GoatViewProvider(context.extensionUri);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      GoatViewProvider.viewType,
      provider
    )
  );
}

export function deactivate(): void {}

function getNonce(): string {
  const possible =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

  let text = '';

  for (let i = 0; i < 32; i++) {
    text += possible.charAt(
      Math.floor(Math.random() * possible.length)
    );
  }

  return text;
}
