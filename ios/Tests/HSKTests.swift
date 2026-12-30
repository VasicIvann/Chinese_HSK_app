import SwiftUI
import UserNotifications
import WidgetKit
import XCTest

@testable import HSKTrainer

final class HSKTests: XCTestCase {
    private var paris: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "Europe/Paris")!
        return calendar
    }()

    private func date(_ text: String) -> Date { ISO8601DateFormatter().date(from: text)! }

    // MARK: Words

    func testWordsAreComplete() {
        XCTAssertGreaterThan(Words.all.count, 500)
        XCTAssertEqual(Set(Words.all.map(\.hanzi)).count, Words.all.count)
        for word in Words.all { XCTAssertFalse(word.pinyin.isEmpty || word.english.isEmpty || word.french.isEmpty, word.hanzi) }
    }

    func testOneWordADay() {
        let evening = date("2026-12-30T22:30:00Z") // 23:30 in Paris
        let night = date("2026-12-30T23:30:00Z") // 00:30, the day after
        let today = Words.ofDay(evening, calendar: paris)
        XCTAssertEqual(today, Words.ofDay(date("2026-12-30T06:00:00Z"), calendar: paris))
        XCTAssertNotEqual(today, Words.ofDay(night, calendar: paris))
        XCTAssertEqual(Words.ofDay(night, calendar: paris), Words.ofDay(evening, skipped: 1, calendar: paris))
        XCTAssertEqual(today, Words.ofDay(evening, skipped: Words.all.count, calendar: paris))
    }

    // MARK: Links

    func testOnlyOurPagesOpen() {
        XCTAssertEqual(Links.page(from: URL(string: "hsktrainer://speaking")!)?.absoluteString, "https://www.hsktrainer.com/speaking?utm_source=ios-app")
        XCTAssertNotNil(Links.page(from: URL(string: "https://hsktrainer.com/fr")!))
        for bad in ["https://example.com/", "http://hsktrainer.com/", "https://hsktrainer.com.example.org/", "hsktrainer://", "hsktrainer://open", "javascript:alert(1)"] {
            XCTAssertNil(Links.page(from: URL(string: bad)!), bad)
        }
    }

    // MARK: Reminders

    func testTwoWeeksOfReminders() throws {
        let morning = date("2026-12-30T08:00:00Z")
        let all = Reminders.requests(time: "19:30", practised: nil, now: morning, calendar: paris)
        XCTAssertEqual(all.count, 14)
        XCTAssertEqual(all.first?.identifier, "daily.2026-12-30")
        let trigger = try XCTUnwrap(all.first?.trigger as? UNCalendarNotificationTrigger)
        XCTAssertEqual(trigger.dateComponents.hour, 19)
        XCTAssertEqual(trigger.dateComponents.minute, 30)
        XCTAssertFalse(trigger.repeats)
        // Each day has its own word.
        XCTAssertGreaterThan(Set(all.map(\.content.title)).count, 10)
    }

    func testNoReminderOnceDoneOrPast() {
        let evening = date("2026-12-30T19:00:00Z") // 20:00
        XCTAssertEqual(Reminders.requests(time: "19:30", practised: nil, now: evening, calendar: paris).first?.identifier, "daily.2026-12-31")
        let morning = date("2026-12-30T08:00:00Z")
        let done = Reminders.requests(time: "19:30", practised: "2026-12-30", now: morning, calendar: paris)
        XCTAssertEqual(done.first?.identifier, "daily.2026-12-31")
        XCTAssertTrue(Reminders.requests(time: "25:00", practised: nil, now: morning, calendar: paris).isEmpty)
    }

    @MainActor
    func testTheSiteCanOnlyAskKnownThings() async {
        let answer = await Bridge().answer("format-disk", [:])
        XCTAssertEqual(answer["unknown"] as? String, "format-disk")
        let state = await Bridge().answer("reminder.get", [:])
        XCTAssertTrue(state["time"] is NSNull)
    }

    // MARK: Pictures, kept by ios/tools/simulator.sh

    @MainActor
    func testDrawTheWidgets() throws {
        let folder = URL(fileURLWithPath: ProcessInfo.processInfo.environment["HSK_PICTURES"] ?? "/tmp/hsk-widget")
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let short = Word(hanzi: "雪", pinyin: "xuě", english: "snow", french: "neige")
        let long = Word(hanzi: "服务员", pinyin: "fúwùyuán", english: "waiter, server", french: "serveur, employé")
        let sizes: [(String, WidgetFamily, Word, CGSize, ColorScheme)] = [
            ("small-light", .systemSmall, short, CGSize(width: 158, height: 158), .light),
            ("small-dark", .systemSmall, long, CGSize(width: 158, height: 158), .dark),
            ("medium", .systemMedium, long, CGSize(width: 338, height: 158), .light),
            ("lock", .accessoryRectangular, long, CGSize(width: 160, height: 72), .dark),
        ]
        for (name, family, word, size, scheme) in sizes {
            let view = WordView(word: word, family: family)
                .padding(family == .accessoryRectangular ? 0 : 16)
                .frame(width: size.width, height: size.height)
                .background(family == .accessoryRectangular ? Color.gray : WordView.paper)
                .environment(\.colorScheme, scheme)
            let renderer = ImageRenderer(content: view)
            renderer.scale = 3
            let image = try XCTUnwrap(renderer.uiImage, name)
            try XCTUnwrap(image.pngData()).write(to: folder.appendingPathComponent("widget-\(name).png"))
        }
    }
}
