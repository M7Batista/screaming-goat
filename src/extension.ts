
import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

class GoatViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'screamingGoat.goatView';

    private webviewView?: vscode.WebviewView;

    constructor(private readonly extensionUri: vscode.Uri) { }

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
        // Send current settings to the Webview.
        this.updateSettings();

        // Receive setting changes from the Webview.
        webviewView.webview.onDidReceiveMessage(message => {
            if (message.command !== 'updateSetting') {
                return;
            }

            const config = vscode.workspace.getConfiguration('screamingGoat');

            config.update(
                message.setting,
                message.value,
                vscode.ConfigurationTarget.Global
            );
        });
    }

    public scream(): void {
        this.webviewView?.webview.postMessage({
            command: 'autoScream'
        });
    }
    public updateSettings(): void {
        if (!this.webviewView) {
            return;
        }

        const config = vscode.workspace.getConfiguration('screamingGoat');

        this.webviewView.webview.postMessage({
            command: 'updateSettings',
            autoScreamOnProblems: config.get<boolean>(
                'autoScreamOnProblems',
                true
            ),
            autoScreamOnTaskErrors: config.get<boolean>(
                'autoScreamOnTaskErrors',
                true
            )
        });
    }

    private getHtml(webview: vscode.Webview): string {
        const mediaPath = vscode.Uri.joinPath(this.extensionUri, 'media');

        const idleSprite = webview.asWebviewUri(
            vscode.Uri.joinPath(mediaPath, 'animations', 'goat_idle.png')
        ).toString();

        const screamSprite = webview.asWebviewUri(
            vscode.Uri.joinPath(mediaPath, 'animations', 'goat_scream.png')
        ).toString();

        const audioDirectory = path.join(
            this.extensionUri.fsPath,
            'media',
            'audio'
        );

        let audioFiles: string[] = [];

        if (fs.existsSync(audioDirectory)) {
            audioFiles = fs.readdirSync(audioDirectory)
                .filter(file => /\.(wav|mp3|ogg)$/i.test(file)
                    && fs.statSync(path.join(audioDirectory, file)).isFile())
                .map(file =>
                    webview.asWebviewUri(
                        vscode.Uri.joinPath(mediaPath, 'audio', file)
                    ).toString()
                );
        }

        const htmlPath = path.join(
            this.extensionUri.fsPath,
            'src',
            'goatView.html'
        );

        let html = fs.readFileSync(htmlPath, 'utf8');

        html = html.replace(/{{NONCE}}/g, getNonce());
        html = html.replace(/{{IDLE_SPRITE}}/g, idleSprite);
        html = html.replace(/{{SCREAM_SPRITE}}/g, screamSprite);
        html = html.replace(/{{AUDIO_FILES}}/g, JSON.stringify(audioFiles));
        html = html.replace(/{{CSP_SOURCE}}/g, webview.cspSource);

        return html;
    }
}

export function activate(context: vscode.ExtensionContext): void {
    const provider = new GoatViewProvider(context.extensionUri);

    const registration = vscode.window.registerWebviewViewProvider(
        GoatViewProvider.viewType,
        provider
    );

    context.subscriptions.push(registration);
    // Keep the Webview settings synchronized with VS Code settings.
    const settingsListener = vscode.workspace.onDidChangeConfiguration(event => {
        if (event.affectsConfiguration('screamingGoat')) {
            provider.updateSettings();
        }
    });

    context.subscriptions.push(settingsListener);

    // =====================================
    // PROBLEMS PANEL - NEW ERRORS
    // =====================================

    function getDiagnosticKey(diagnostic: vscode.Diagnostic): string {
        return [
            diagnostic.message,
            diagnostic.range.start.line,
            diagnostic.range.start.character,
            diagnostic.range.end.line,
            diagnostic.range.end.character,
            diagnostic.source ?? ''
        ].join('|');
    }

    function getErrorKeys(uri: vscode.Uri): Set<string> {
        const diagnostics = vscode.languages.getDiagnostics(uri);

        return new Set(
            diagnostics
                .filter(diagnostic =>
                    diagnostic.severity === vscode.DiagnosticSeverity.Error
                )
                .map(getDiagnosticKey)
        );
    }

    // Existing errors will not trigger screams on startup.
    const knownErrors = new Map<string, Set<string>>();

    for (const [uri, diagnostics] of vscode.languages.getDiagnostics()) {
        const errors = new Set(
            diagnostics
                .filter(diagnostic =>
                    diagnostic.severity === vscode.DiagnosticSeverity.Error
                )
                .map(getDiagnosticKey)
        );

        knownErrors.set(uri.toString(), errors);
    }

    const diagnosticsListener =
        vscode.languages.onDidChangeDiagnostics(event => {
            let hasNewError = false;

            for (const uri of event.uris) {
                const uriKey = uri.toString();
                const currentErrors = getErrorKeys(uri);
                const previousErrors =
                    knownErrors.get(uriKey) ?? new Set<string>();

                for (const error of currentErrors) {
                    if (!previousErrors.has(error)) {
                        hasNewError = true;
                        break;
                    }
                }

                knownErrors.set(uriKey, currentErrors);
            }

            if (!hasNewError) {
                return;
            }

            const config =
                vscode.workspace.getConfiguration('screamingGoat');

            if (config.get<boolean>('autoScreamOnProblems', true)) {
                provider.scream();
            }
        });

    context.subscriptions.push(diagnosticsListener);

    // =====================================
    // TASKS - FAILED TASK
    // =====================================

    const taskErrorListener = vscode.tasks.onDidEndTaskProcess(event => {
        if (event.exitCode === undefined || event.exitCode === 0) {
            return;
        }

        const config =
            vscode.workspace.getConfiguration('screamingGoat');

        if (config.get<boolean>('autoScreamOnTaskErrors', true)) {
            provider.scream();
        }
    });

    context.subscriptions.push(taskErrorListener);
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

export function deactivate(): void { }
