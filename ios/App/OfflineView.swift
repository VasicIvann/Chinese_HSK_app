import SwiftUI

/// Without a connection: a pile of cards to turn over.
struct OfflineView: View {
    let retry: () -> Void
    @State private var word = Words.all.randomElement() ?? Words.fallback
    @State private var turned = false

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            VStack(alignment: .leading, spacing: 4) {
                Text("offline_title").font(.title2.bold())
                Text("offline_intro").foregroundStyle(.secondary)
            }
            Button(action: turn) {
                VStack(spacing: 10) {
                    Text(word.hanzi)
                        .font(.system(size: 110, weight: .medium, design: .serif))
                        .minimumScaleFactor(0.4)
                        .lineLimit(1)
                    Group {
                        Text(word.pinyin).font(.title.weight(.semibold)).foregroundStyle(Color.accentColor)
                        Text(word.meaning).font(.title3)
                    }
                    .opacity(turned ? 1 : 0)
                    .accessibilityHidden(!turned)
                    Text("offline_turn").font(.footnote).foregroundStyle(.secondary).opacity(turned ? 0 : 1).accessibilityHidden(turned)
                }
                .padding(24)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Color(uiColor: .secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 28, style: .continuous))
            }
            .buttonStyle(.plain)
            HStack(spacing: 12) {
                Button(action: next) { Text("offline_next").frame(maxWidth: .infinity) }.buttonStyle(.bordered)
                Button(action: retry) { Text("offline_retry").frame(maxWidth: .infinity) }.buttonStyle(.borderedProminent)
            }
            .controlSize(.large)
        }
        .padding(20)
        .frame(maxWidth: 560)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(uiColor: .systemGroupedBackground).ignoresSafeArea())
    }

    private func turn() {
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        if turned { next() } else { withAnimation(.easeOut(duration: 0.2)) { turned = true } }
    }

    private func next() {
        turned = false
        word = Words.all.randomElement() ?? word
    }
}
