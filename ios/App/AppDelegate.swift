import Combine
import SwiftUI
import UserNotifications

@main
final class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }

    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let configuration = UISceneConfiguration(name: nil, sessionRole: session.role)
        configuration.delegateClass = SceneDelegate.self
        return configuration
    }

    /// A reminder touched: back to the exercises.
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse) async {
        await MainActor.run { SiteModel.shared.open(Links.home) }
    }

    /// The app is open: nothing to remind, except when the learner tries the notification.
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions {
        notification.request.identifier == Reminders.trialID ? [.banner, .sound] : []
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        // Opened by a widget or a shortcut: that page comes first.
        if let url = options.urlContexts.first?.url { SiteModel.shared.open(url) }
        if let item = options.shortcutItem { SiteModel.shared.open(item) }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = RootController(site: .shared)
        window.tintColor = UIColor(named: "AccentColor")
        window.makeKeyAndVisible()
        self.window = window
    }

    func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
        if let url = contexts.first?.url { SiteModel.shared.open(url) }
    }

    func windowScene(_ scene: UIWindowScene, performActionFor item: UIApplicationShortcutItem, completionHandler: @escaping (Bool) -> Void) {
        SiteModel.shared.open(item)
        completionHandler(true)
    }

    /// The next two weeks of reminders are written again at each visit.
    func sceneDidBecomeActive(_ scene: UIScene) { Reminders.shared.refresh() }
}

/// Only here for the status bar: white or black, whatever reads best on the page behind it. (Asking
/// SwiftUI for a colour scheme instead would also change what the site sees of the phone's.)
final class RootController: UIHostingController<RootView> {
    private var watching: AnyCancellable?
    private var style = UIStatusBarStyle.lightContent

    init(site: SiteModel) {
        super.init(rootView: RootView(site: site))
        watching = site.$state.combineLatest(site.$background)
            .receive(on: DispatchQueue.main)
            .sink { [weak self] state, background in
                switch state {
                case .loading: self?.style = .lightContent
                case .offline: self?.style = .default
                case .shown: self?.style = background.isDark ? .lightContent : .darkContent
                }
                self?.setNeedsStatusBarAppearanceUpdate()
            }
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("not used") }

    override var preferredStatusBarStyle: UIStatusBarStyle { style }
}
