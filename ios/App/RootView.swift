import SwiftUI

/// The site under the status bar, or cards to review when there is no connection.
struct RootView: View {
    @ObservedObject var site: SiteModel

    var body: some View {
        ZStack {
            Color(uiColor: site.background).ignoresSafeArea()
            SiteView(site: site)
                .ignoresSafeArea(.container, edges: .bottom)
                .opacity(site.state == .shown ? 1 : 0)
            switch site.state {
            case .loading: Splash().transition(.opacity)
            case .offline: OfflineView(retry: site.retry).transition(.opacity)
            case .shown: EmptyView()
            }
        }
        .animation(.easeOut(duration: 0.25), value: site.state)
        .preferredColorScheme(site.state == .shown ? site.scheme : nil)
    }
}

/// Same drawing as the launch screen, until the first page is there.
struct Splash: View {
    var body: some View {
        ZStack {
            Color("LaunchBackground").ignoresSafeArea()
            Image("LaunchLogo").accessibilityLabel("HSK Trainer")
        }
    }
}
