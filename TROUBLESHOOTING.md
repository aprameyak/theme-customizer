# Troubleshooting

This guide covers common problems with Theme Customizer, the VS Code extension for editing theme, UI and syntax colours through a colour picker panel.

## The colour picker panel does not open

- Confirm that the extension is installed and enabled for the current workspace.
- Reload the VS Code window and run **Open Theme Customizer** from the Command Palette again.
- Check the VS Code developer console and extension output for errors.
- Disable other theme or colour extensions temporarily to rule out a conflict.

## A colour change does not apply

- Click **Apply Custom Theme** unless `themeCustomizer.autoApply` is turned on.
- Check that you edited the setting, UI element or syntax token you intended to change.
- Confirm that the base theme in use is the theme you were editing.
- Look for a later entry in your settings that overrides the same colour.
- Reload the window after saving settings so VS Code picks up the change.

## Colours look different from what you picked

- Compare the selected colour value with the value saved in settings.
- Check whether another extension or a workspace setting is overriding the same token.
- Try the same change with a built-in base theme to see whether the problem follows the theme.

## Still stuck

Follow [SUPPORT.md](SUPPORT.md) and include your Theme Customizer and VS Code versions, your operating system, the base theme, the setting you changed and any error message you saw.
