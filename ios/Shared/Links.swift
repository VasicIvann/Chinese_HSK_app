import Foundation

enum Links {
    /// With "www": hsktrainer.com only redirects there.
    static let host = "www.hsktrainer.com"
    private static let hosts: Set = [host, "hsktrainer.com"]

    static func page(_ path: String) -> URL {
        URL(string: "https://\(host)/\(path)?utm_source=ios-app")!
    }

    static let home = page("comprehension")

    static func isOurs(_ url: URL?) -> Bool {
        url?.scheme?.lowercased() == "https" && hosts.contains(url?.host?.lowercased() ?? "")
    }

    /// Page asked by a shortcut: hsktrainer://speaking → /speaking. The widgets use hsktrainer://open: the
    /// app opens where it was left, maybe in the middle of an exercise.
    static func page(from url: URL) -> URL? {
        if isOurs(url) { return url }
        guard url.scheme == "hsktrainer", let name = url.host, name != "open",
              name.range(of: "^[a-z-]{1,40}$", options: .regularExpression) != nil else { return nil }
        return page(name)
    }
}
