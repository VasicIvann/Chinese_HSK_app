import Foundation
import UserNotifications

/// The daily reminder, kept on the device: no server, works offline and in every country.
///
/// Each day has its own notification, with the word of that day. The day's one is removed once the
/// learner has practised. Two weeks are written ahead, again at each visit: someone who no longer
/// opens the app is left in peace after that.
@MainActor
final class Reminders {
    static let shared = Reminders()
    nonisolated static let days = 14
    nonisolated static let trialID = "trial"
    nonisolated private static let prefix = "daily."

    private let center = UNUserNotificationCenter.current()
    private let store: UserDefaults

    init(store: UserDefaults = .standard) { self.store = store }

    /// "19:30", or nil when the reminder is off.
    var time: String? { store.string(forKey: "reminder.time") }

    func state() async -> [String: Any] {
        let status = await center.notificationSettings().authorizationStatus
        return ["time": time ?? NSNull(), "blocked": status == .denied]
    }

    func set(_ time: String?) async -> [String: Any] {
        guard let time else {
            store.removeObject(forKey: "reminder.time")
            center.removeAllPendingNotificationRequests()
            return await state()
        }
        guard Self.parse(time) != nil else { return await state() }
        let allowed = (try? await center.requestAuthorization(options: [.alert, .sound])) ?? false
        guard allowed else {
            var answer = await state()
            answer["refused"] = true
            return answer
        }
        store.set(time, forKey: "reminder.time")
        refresh()
        return await state()
    }

    func practisedToday(now: Date = Date()) {
        let today = Self.day(now)
        guard store.string(forKey: "practised.day") != today else { return }
        store.set(today, forKey: "practised.day")
        refresh()
    }

    func refresh() {
        guard let time else { return }
        let requests = Self.requests(time: time, practised: store.string(forKey: "practised.day"), now: Date())
        center.removePendingNotificationRequests(withIdentifiers: (0 ... Self.days + 1).map { Self.prefix + Self.day(Date().addingTimeInterval(Double($0 - 1) * 86_400)) })
        requests.forEach { center.add($0) }
    }

    func tryNow() async -> Bool {
        let content = UNMutableNotificationContent()
        content.title = String(localized: "trial_title")
        content.body = String(localized: "trial_body")
        content.sound = .default
        let request = UNNotificationRequest(identifier: Self.trialID, content: content, trigger: UNTimeIntervalNotificationTrigger(timeInterval: 2, repeats: false))
        return (try? await center.add(request)) != nil
    }

    // MARK: What is written, separate from the phone so that it can be tested

    nonisolated static func requests(time: String, practised: String?, now: Date, calendar: Calendar = .current) -> [UNNotificationRequest] {
        guard let (hour, minute) = parse(time) else { return [] }
        return (0 ..< days).compactMap { offset in
            guard let date = calendar.date(byAdding: .day, value: offset, to: now) else { return nil }
            let id = day(date, calendar: calendar)
            var at = calendar.dateComponents([.year, .month, .day], from: date)
            at.hour = hour
            at.minute = minute
            guard id != practised, let moment = calendar.date(from: at), moment > now else { return nil }
            let word = Words.ofDay(date, calendar: calendar)
            let content = UNMutableNotificationContent()
            content.title = "\(word.hanzi)  \(word.pinyin)"
            content.body = String(format: String(localized: "reminder_body"), word.meaning)
            content.sound = .default
            return UNNotificationRequest(identifier: prefix + id, content: content, trigger: UNCalendarNotificationTrigger(dateMatching: at, repeats: false))
        }
    }

    nonisolated static func parse(_ time: String) -> (Int, Int)? {
        let parts = time.split(separator: ":").compactMap { Int($0) }
        guard parts.count == 2, (0 ... 23).contains(parts[0]), (0 ... 59).contains(parts[1]) else { return nil }
        return (parts[0], parts[1])
    }

    nonisolated static func day(_ date: Date, calendar: Calendar = .current) -> String {
        let c = calendar.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }
}
