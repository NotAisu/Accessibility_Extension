// The final Allyproof (#164) only brings Allyward along (extensionPack) and says once that Allyproof can go.
const vscode = require('vscode');

const noticeShown = 'allyproof.renameNoticeShown';

exports.activate = function activate(context) {
    if (context.globalState.get(noticeShown)) return;
    void context.globalState.update(noticeShown, true);
    void vscode.window.showInformationMessage('Allyproof is now Allyward; you can uninstall Allyproof.');
};

exports.deactivate = function deactivate() {};
