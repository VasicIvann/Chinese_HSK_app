import SwiftUI
import WidgetKit

/// The word of the day, in the sizes of the home screen and of the lock screen.
struct WordView: View {
    let word: Word
    let family: WidgetFamily

    static let paper = Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 0.157, green: 0.137, blue: 0.125, alpha: 1) : UIColor(red: 0.984, green: 0.973, blue: 0.953, alpha: 1) })
    static let red = Color(uiColor: UIColor { $0.userInterfaceStyle == .dark ? UIColor(red: 0.94, green: 0.48, blue: 0.42, alpha: 1) : UIColor(red: 0.718, green: 0.173, blue: 0.125, alpha: 1) })

    var body: some View {
        switch family {
        case .accessoryInline:
            Text("\(word.hanzi) \(word.pinyin) · \(word.meaning)")
        case .accessoryCircular:
            VStack(spacing: 0) {
                Text(word.hanzi).font(.system(size: 22, weight: .semibold)).minimumScaleFactor(0.5)
                Text(word.pinyin).font(.system(size: 10)).minimumScaleFactor(0.5)
            }
            .lineLimit(1)
        case .accessoryRectangular:
            HStack(spacing: 8) {
                Text(word.hanzi).font(.system(size: 34, weight: .semibold)).minimumScaleFactor(0.5)
                VStack(alignment: .leading, spacing: 1) {
                    Text(word.pinyin).font(.headline)
                    Text(word.meaning).font(.caption)
                }
                .minimumScaleFactor(0.7)
                Spacer(minLength: 0)
            }
            .lineLimit(1)
        case .systemMedium:
            HStack(spacing: 18) {
                hanzi(size: 84)
                VStack(alignment: .leading, spacing: 4) { details(alignment: .leading) }
                Spacer(minLength: 0)
            }
        default:
            VStack(spacing: 3) {
                hanzi(size: 66).frame(maxHeight: .infinity)
                details(alignment: .center)
            }
            .frame(maxWidth: .infinity)
        }
    }

    private func hanzi(size: CGFloat) -> some View {
        Text(word.hanzi).font(.system(size: size, weight: .semibold)).minimumScaleFactor(0.35).lineLimit(1)
    }

    @ViewBuilder
    private func details(alignment: HorizontalAlignment) -> some View {
        Text(word.pinyin).font(.system(size: 17, weight: .bold)).foregroundStyle(Self.red).lineLimit(1).minimumScaleFactor(0.6)
        Text(word.meaning).font(.system(size: 14)).foregroundStyle(.secondary).lineLimit(alignment == .leading ? 2 : 1).minimumScaleFactor(0.7)
    }
}
