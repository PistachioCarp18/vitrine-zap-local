# Gerar os ícones PNG a partir do SVG da marca

Os PNGs do app ficam em `assets/icons/`: 32, 180, 192, 512 e maskable 512. Eles saem de `assets/brand/vitrinezap-symbol.svg` e `vitrinezap-maskable.svg`.

Para trocar de conceito:
1. Copie os 6 SVGs de `docs/v19/logo/<conceito>/` para `assets/brand/`, mantendo o prefixo `vitrinezap-`.
2. Gere os PNGs com o Chrome headless, sem dependência nova. No PowerShell:

```powershell
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
foreach ($s in 32,180,192,512) { & $chrome --headless=new --disable-gpu --hide-scrollbars --default-background-color=00000000 --window-size=$s,$s --screenshot="$PWD\assets\icons\icon-$s.png" "file:///$PWD/assets/brand/vitrinezap-symbol.svg" }
& $chrome --headless=new --disable-gpu --hide-scrollbars --window-size=512,512 --screenshot="$PWD\assets\icons\maskable-512.png" "file:///$PWD/assets/brand/vitrinezap-maskable.svg"
```

3. Renomeie dois arquivos: `icon-32.png` para `favicon-32.png` e `icon-180.png` para `apple-touch-180.png`.
4. Troque o `CACHE_NAME` em `sw.js`, para que os aparelhos baixem os ícones novos.

O SVG precisa ter `width` e `height` iguais ao `viewBox`; senão a captura sai cortada.
