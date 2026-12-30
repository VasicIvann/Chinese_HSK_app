import Foundation

enum Links {
    static let host = "hsktrainer.com"

    static func page(_ path: String) -> URL {
        URL(string: "https://\(host)/\(path)?utm_source=ios-app")!
    }

    static let home = page("comprehension")

    static func isOurs(_ url: URL?) -> Bool {
        url?.scheme?.lowercased() == "https" && url?.host?.lowercased() == host
    }

    /// Page asked by a widget, a notification or a shortcut: hsktrainer://speaking → /speaking.
    static func page(from url: URL) -> URL? {
        if isOurs(url) { return url }
        guard url.scheme == "hsktrainer", let name = url.host,
              name.range(of: "^[a-z-]{1,40}$", options: .regularExpression) != nil else { return nil }
        return page(name)
    }
}
