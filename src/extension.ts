import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

class GoatViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'screamingGoat.goatView';

    private webviewView?: vscode.WebviewView;

    constructor(private readonly extensionUri: vscode.Uri) {}

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        token: vscode.CancellationToken
    ): void {
        this.webviewView = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [
                vscode.Uri.joinPath(this.extensionUri, 'media')
            ]
        };

        webviewView.webview.html = this.getHtml(webviewView.webview);
    }

    private getHtml(webview: vscode.Webview): string {
        const mediaPath = vscode.Uri.joinPath(this.extensionUri, 'media');

        const idleSprite = webview.asWebviewUri(
            vscode.Uri.joinPath(mediaPath, 'animations', 'goat_idle.png')
        );

        const screamSprite = webview.asWebviewUri(
            vscode.Uri.joinPath(mediaPath, 'animations', 'goat_scream.png')
        );

        const audioDirectory = path.join(
            this.extensionUri.fsPath,
            'media',
            'audio'
        );

        let audioFiles: string[] = [];

        if (fs.existsSync(audioDirectory)) {
            audioFiles = fs.readdirSync(audioDirectory)
                .filter(file => /\.(wav|mp3|ogg)$/i.test(file))
                .map(file => {
                    const fileUri = webview.asWebviewUri(
                        vscode.Uri.joinPath(mediaPath, 'audio', file)
                    );
                    return fileUri.toString();
                });
        }

        const nonce = getNonce();

        return /* html */ `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">

            <meta
                name="viewport"
                content="width=device-width, initial-scale=1.0"
            >

            <meta
                http-equiv="Content-Security-Policy"
                content="
                    default-src 'none';
                    img-src ${webview.cspSource} data:;
                    media-src ${webview.cspSource};
                    style-src ${webview.cspSource} 'unsafe-inline';
                    script-src 'nonce-${nonce}';
                "
            >

            <title>Screaming Goat</title>

            <style>
                body {
                    padding: 12px;
                    margin: 0;
                    font-family: var(--vscode-font-family);
                    color: var(--vscode-foreground);
                    background: var(--vscode-sideBar-background);
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    overflow-x: hidden;
                }

                .goat-container {
                    position: relative;
                    width: min(100%, 260px);
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                }

                .goat-button {
                    border: none;
                    padding: 0;
                    margin: 0;
                    background: transparent;
                    cursor: pointer;
                    outline: none;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    width: 100%;
                    -webkit-tap-highlight-color: transparent;
                }

                .goat-button:focus-visible {
                    outline: 1px solid var(--vscode-focusBorder);
                    outline-offset: 4px;
                    border-radius: 8px;
                }

                #goat {
                    width: 220px;
                    height: 220px;
                    max-width: 100%;
                    background-repeat: no-repeat;
                    background-size: 400% 200%;
                    image-rendering: pixelated;
                    image-rendering: crisp-edges;
                    user-select: none;
                    pointer-events: none;
                }

                .settings-panel {
                    display: none;
                    width: 100%;
                    margin-top: 8px;
                    padding: 10px;
                    box-sizing: border-box;

                    background: var(--vscode-editorWidget-background);
                    border: 1px solid var(--vscode-widget-border);
                    border-radius: 6px;

                    align-items: center;
                    justify-content: center;
                    flex-wrap: wrap;
                    gap: 8px;
                }

                .settings-panel.open {
                    display: flex;
                }

                .settings-panel label {
                    font-size: 12px;
                }

                .settings-panel input[type="range"] {
                    width: 100px;
                }

                button.small {
                    border: none;
                    padding: 4px 10px;
                    border-radius: 4px;
                    cursor: pointer;

                    color: var(--vscode-button-foreground);
                    background: var(--vscode-button-background);
                }

                button.small:hover {
                    background: var(--vscode-button-hoverBackground);
                }

                #status {
                    font-size: 11px;
                    opacity: .75;
                    text-align: center;
                    width: 100%;
                }

                .hint {
                    margin-top: 6px;
                    font-size: 11px;
                    opacity: .6;
                    text-align: center;
                }
            </style>
        </head>

        <body>
            <div class="goat-container">

                <button
                    class="goat-button"
                    id="goatButton"
                    title="Left-click to scream, right-click for settings"
                    aria-label="Make the goat scream"
                >
                    <div
                        id="goat"
                        role="img"
                        aria-label="Pixel-art goat"
                    ></div>
                </button>

                <div class="settings-panel" id="settingsPanel">

                    <label for="volume">Volume</label>

                    <input
                        id="volume"
                        type="range"
                        min="0"
                        max="100"
                        value="70"
                    >

                    <button
                        class="small"
                        id="muteButton"
                    >
                        Mute
                    </button>

                    <div id="status" aria-live="polite">
                        Ready to scream.
                    </div>
                </div>

                <div class="hint">
                    Click to scream · Right-click for settings
                </div>

            </div>

            <script nonce="${nonce}">
                const idleSprite = '${idleSprite}';
                const screamSprite = '${screamSprite}';

                const audioFiles = ${JSON.stringify(audioFiles)};

                const goat = document.getElementById('goat');
                const clickButton = document.getElementById('goatButton');
                const settingsPanel = document.getElementById('settingsPanel');
                const volumeSlider = document.getElementById('volume');
                const muteButton = document.getElementById('muteButton');
                const status = document.getElementById('status');

                let currentAudio = null;
                let previousSoundIndex = -1;

                let animationTimer = null;
                let isScreaming = false;
                let isMuted = false;

                let volume = 0.7;

                // =========================
                // IDLE ANIMATION
                // =========================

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
                      { row: 0, col: 0, duration: 200 },
                      { row: 0, col: 1, duration: 200 },
                      { row: 0, col: 2, duration: 200 },
                      { row: 0, col: 3, duration: 200 },

                      { row: 1, col: 0, duration: 400 },
                      { row: 1, col: 1, duration: 200 },
                      { row: 1, col: 2, duration: 200 },
                      { row: 1, col: 3, duration: 200 }
                    ];

                // =========================
                // SPRITE FRAME
                // =========================

                function showFrame(sheet, frame) {
                    goat.style.backgroundImage = 'url(' + sheet + ')';

                    const x = (frame.col / 3) * 100;
                    const y = frame.row * 100;

                    goat.style.backgroundPosition =
                        x + '% ' + y + '%';
                }

                // =========================
                // ANIMATION CONTROL
                // =========================

                function stopAnimation() {
                    if (animationTimer !== null) {
                        clearTimeout(animationTimer);
                        animationTimer = null;
                    }
                }

                function playAnimation(frames, sheet, loop, onComplete) {
                    stopAnimation();

                    let frameIndex = 0;

                    function nextFrame() {
                        if (frameIndex >= frames.length) {
                            if (loop) {
                                frameIndex = 0;
                            } else {
                                if (onComplete) {
                                    onComplete();
                                }
                                return;
                            }
                        }

                        const frame = frames[frameIndex];

                        showFrame(sheet, frame);

                        animationTimer = setTimeout(() => {
                            frameIndex++;
                            nextFrame();
                        }, frame.duration);
                    }

                    nextFrame();
                }

                function playIdle() {
                    if (isScreaming) {
                        return;
                    }

                    playAnimation(
                        idleFrames,
                        idleSprite,
                        true
                    );
                }

                // =========================
                // RANDOM SOUND
                // =========================

                function chooseRandomSound() {
                    if (audioFiles.length === 0) {
                        return null;
                    }

                    if (audioFiles.length === 1) {
                        previousSoundIndex = 0;
                        return audioFiles[0];
                    }

                    let randomIndex;

                    do {
                        randomIndex = Math.floor(
                            Math.random() * audioFiles.length
                        );
                    } while (randomIndex === previousSoundIndex);

                    previousSoundIndex = randomIndex;

                    return audioFiles[randomIndex];
                }

                // =========================
                // AUDIO
                // =========================

                function stopCurrentAudio() {
                    if (currentAudio) {
                        currentAudio.pause();
                        currentAudio.currentTime = 0;
                        currentAudio = null;
                    }
                }

                function playRandomSound() {
                    const sound = chooseRandomSound();

                    if (!sound) {
                        status.textContent = 'No audio files found.';
                        return;
                    }

                    stopCurrentAudio();

                    currentAudio = new Audio(sound);
                    currentAudio.volume = isMuted ? 0 : volume;

                    currentAudio.play().catch(error => {
                        console.error('Audio playback error:', error);
                        status.textContent = 'Could not play audio.';
                    });
                }

                // =========================
                // SCREAM
                // =========================

                function playGoatScream() {
                    if (audioFiles.length === 0) {
                        status.textContent = 'No audio files found.';
                        return;
                    }

                    isScreaming = true;
                    status.textContent = 'Meeeeeh!';

                    stopAnimation();
                    playRandomSound();

                    playAnimation(
                        screamFrames,
                        screamSprite,
                        false,
                        () => {
                            isScreaming = false;
                            status.textContent = 'Ready to scream.';
                            playIdle();
                        }
                    );
                }

                // =========================
                // VOLUME
                // =========================

                volumeSlider.addEventListener('input', () => {
                    volume = Number(volumeSlider.value) / 100;

                    if (currentAudio && !isMuted) {
                        currentAudio.volume = volume;
                    }
                });

                // =========================
                // MUTE
                // =========================

                muteButton.addEventListener('click', () => {
                    isMuted = !isMuted;

                    if (currentAudio) {
                        currentAudio.volume = isMuted ? 0 : volume;
                    }

                    muteButton.textContent = isMuted ? 'Unmute' : 'Mute';
                });

                // =========================
                // GOAT INTERACTION
                // =========================

                clickButton.addEventListener(
                    'click',
                    playGoatScream
                );

                // Right-click opens/closes the settings panel.
                clickButton.addEventListener('contextmenu', (event) => {
                    event.preventDefault();
                    settingsPanel.classList.toggle('open');
                });

                // Clicking outside closes the settings panel.
                document.addEventListener('click', (event) => {
                    if (
                        !settingsPanel.contains(event.target) &&
                        !clickButton.contains(event.target)
                    ) {
                        settingsPanel.classList.remove('open');
                    }
                });

                // Escape closes the settings panel.
                document.addEventListener('keydown', (event) => {
                    if (event.key === 'Escape') {
                        settingsPanel.classList.remove('open');
                    }
                });

                // =========================
                // START
                // =========================

                playIdle();
            </script>
        </body>
        </html>
        `;
    }
}

function getNonce(): string {
    let text = '';
    const possible =
        'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

    for (let i = 0; i < 32; i++) {
        text += possible.charAt(
            Math.floor(Math.random() * possible.length)
        );
    }

    return text;
}

export function activate(context: vscode.ExtensionContext): void {
    const provider = new GoatViewProvider(context.extensionUri);

    const registration = vscode.window.registerWebviewViewProvider(
        GoatViewProvider.viewType,
        provider
    );

    context.subscriptions.push(registration);
}

export function deactivate(): void {}