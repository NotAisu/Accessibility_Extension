// The final Allyproof (#164) says once that it is now Allyward, offers to install Allyward and then to uninstall
// itself. No extensionPack: VS Code uninstalls pack members with the pack, so uninstalling Allyproof would remove Allyward.
const vscode = require('vscode');

const noticeShown = 'allyproof.renameNoticeShown';

exports.activate = async function activate(context) {
    if (context.globalState.get(noticeShown)) return;
    await context.globalState.update(noticeShown, true);
    if (!vscode.extensions.getExtension('aisu.allyward')) {
        const install = await vscode.window.showInformationMessage('Allyproof is now Allyward. Install Allyward to keep checking your code.', 'Install Allyward', 'Not now');
        if (install !== 'Install Allyward') return;
        await vscode.commands.executeCommand('workbench.extensions.installExtension', 'aisu.allyward');
    }
    const uninstall = await vscode.window.showInformationMessage('Allyproof is now Allyward; you can uninstall Allyproof.', 'Uninstall Allyproof', 'Not now');
    if (uninstall === 'Uninstall Allyproof') await vscode.commands.executeCommand('workbench.extensions.uninstallExtension', 'aisu.allyproof');
};

exports.deactivate = function deactivate() {};
