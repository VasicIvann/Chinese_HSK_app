import UIKit
import WebKit

/// What the site can ask the app: `await window.webkit.messageHandlers.hsk.postMessage({ type: … })`
/// (frontend/lib/native.ts). Only pages of hsktrainer.com are answered.
final class Bridge: NSObject, WKScriptMessageHandlerWithReply {
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) async -> (Any?, String?) {
        let origin = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame, origin.host == Links.host, origin.protocol == "https",
              let body = message.body as? [String: Any], let type = body["type"] as? String
        else { return (nil, "refused") }
        return (await answer(type, body), nil)
    }

    @MainActor
    func answer(_ type: String, _ body: [String: Any]) async -> [String: Any] {
        switch type {
        case "reminder.get":
            return await Reminders.shared.state()
        case "reminder.set":
            return await Reminders.shared.set(body["time"] as? String)
        case "reminder.test":
            return ["sent": await Reminders.shared.tryNow() ? 1 : 0]
        case "practised":
            Reminders.shared.practisedToday()
        case "haptic":
            switch body["style"] as? String {
            case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "error": UINotificationFeedbackGenerator().notificationOccurred(.error)
            case "heavy": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
            default: UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
        default:
            return ["unknown": type]
        }
        return [:]
    }
}
