# Screaming Goat 🐐

Uma cabra em pixel art que grita dentro do VS Code.

## Como testar
1. Abra esta pasta no VS Code.
2. Aperte **F5** (abre uma janela de desenvolvimento com a extensão).
3. Na paleta de comandos (`Ctrl+Shift+P`), rode **Goat: Abrir cabra**.
4. Clique na cabra, no 🐐 da barra de status, ou rode **Goat: Gritar**.

## Quando ela grita sozinha
- Aparece um novo erro no painel Problemas.
- Uma task termina com erro.
- Um comando do terminal termina com erro (precisa de shell integration).

Tudo isso pode ser desligado em *Configurações > Screaming Goat*. O volume e o intervalo mínimo entre gritos também são configuráveis.

## Instalar de verdade
```
npm i -g @vscode/vsce
vsce package
code --install-extension screaming-goat-0.0.1.vsix
```
(Antes de publicar, troque o campo `publisher` do `package.json`.)

## Sobre o áudio
Os três gritos em `media/` são sintetizados (originais, sem direitos autorais). Para usar outro som, substitua os `.wav`, mantendo os nomes ou ajustando a lista em `extension.js`.
