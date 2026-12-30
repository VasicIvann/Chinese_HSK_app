import AppIntents
import SwiftUI
import WidgetKit

@main
struct HSKWidgets: WidgetBundle {
    var body: some Widget { WordWidget() }
}

struct WordEntry: TimelineEntry {
    let date: Date
    let word: Word
}

struct WordProvider: TimelineProvider {
    static let skipped = "skipped"

    func placeholder(in context: Context) -> WordEntry { WordEntry(date: .now, word: Words.fallback) }

    func getSnapshot(in context: Context, completion: @escaping (WordEntry) -> Void) {
        completion(WordEntry(date: .now, word: Words.ofDay(.now)))
    }

    /// A week ahead: the word changes at midnight by itself.
    func getTimeline(in context: Context, completion: @escaping (Timeline<WordEntry>) -> Void) {
        let skipped = UserDefaults.standard.integer(forKey: Self.skipped)
        let today = Calendar.current.startOfDay(for: .now)
        let entries = (0 ..< 7).compactMap { Calendar.current.date(byAdding: .day, value: $0, to: today) }
            .map { WordEntry(date: $0, word: Words.ofDay($0, skipped: skipped)) }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

@available(iOS 17.0, *)
struct NextWord: AppIntent {
    static var title: LocalizedStringResource = "widget_next"

    func perform() async throws -> some IntentResult {
        let store = UserDefaults.standard
        store.set(store.integer(forKey: WordProvider.skipped) + 1, forKey: WordProvider.skipped)
        return .result()
    }
}

struct WordWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "word", provider: WordProvider()) { WordEntryView(entry: $0) }
            .configurationDisplayName("widget_name")
            .description("widget_about")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryCircular, .accessoryInline])
    }
}

struct WordEntryView: View {
    let entry: WordEntry
    @Environment(\.widgetFamily) private var family

    var body: some View {
        if #available(iOS 17.0, *) {
            WordView(word: entry.word, family: family)
                .overlay(alignment: .topTrailing) {
                    if family == .systemSmall || family == .systemMedium {
                        Button(intent: NextWord()) { Image(systemName: "arrow.right").font(.footnote.bold()).foregroundStyle(.secondary).padding(6) }
                            .buttonStyle(.plain)
                            .accessibilityLabel("widget_next")
                            .offset(x: 6, y: -6)
                    }
                }
                .containerBackground(WordView.paper, for: .widget)
                .widgetURL(URL(string: "hsktrainer://comprehension"))
        } else {
            WordView(word: entry.word, family: family)
                .padding(family == .systemSmall || family == .systemMedium ? 14 : 0)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(family == .systemSmall || family == .systemMedium ? WordView.paper : .clear)
                .widgetURL(URL(string: "hsktrainer://comprehension"))
        }
    }
}
