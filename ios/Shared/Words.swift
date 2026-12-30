import Foundation

/// An everyday word: `Shared/words.json`, written by android/tools/words.py.
struct Word: Equatable, Hashable {
    let hanzi: String
    let pinyin: String
    let english: String
    let french: String

    var meaning: String { Self.inFrench ? french : english }

    static var inFrench: Bool { Bundle.main.preferredLocalizations.first?.hasPrefix("fr") ?? false }
}

enum Words {
    static let all: [Word] = {
        guard let url = Bundle(for: Marker.self).url(forResource: "words", withExtension: "json")
            ?? Bundle.main.url(forResource: "words", withExtension: "json"),
            let data = try? Data(contentsOf: url),
            let rows = try? JSONDecoder().decode([[String]].self, from: data)
        else { return [fallback] }
        let words = rows.filter { $0.count == 4 }.map { Word(hanzi: $0[0], pinyin: $0[1], english: $0[2], french: $0[3]) }
        return words.isEmpty ? [fallback] : words
    }()

    static let fallback = Word(hanzi: "加油", pinyin: "jiāyóu", english: "keep going", french: "courage")

    /// One word a day, the same on every device; `skipped` is how many times "next" was touched.
    static func ofDay(_ date: Date, skipped: Int = 0, calendar: Calendar = .current, in words: [Word] = all) -> Word {
        let day = Int((date.timeIntervalSince1970 + Double(calendar.timeZone.secondsFromGMT(for: date))) / 86_400)
        let index = (day + skipped) % words.count
        return words[index < 0 ? index + words.count : index]
    }

    private final class Marker {}
}
