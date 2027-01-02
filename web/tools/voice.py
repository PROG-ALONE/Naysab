"""صوت رفيق في الجمل الثابتة: المتحدث 4 من Supertonic 3، بكلام مشكول باليد. python3 tools/voice.py [out]
يحتاج النماذج في api/voice/m (sh web/tools/models.sh من جذر المستودع)."""
import importlib.util as u, os, sys, numpy as np
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); s = u.spec_from_file_location("v", os.path.join(R, "api/voice/index.py")); V = u.module_from_spec(s); s.loader.exec_module(V)
P = {"f": ("الفَجْر", "Fajr"), "d": ("الظُّهْر", "Dhuhr"), "j": ("الجُمُعَة", "Friday prayer"), "a": ("العَصْر", "Asr"), "m": ("المَغْرِب", "Maghrib"), "i": ("العِشاء", "Isha")}
L = {
 "hello": ("أَهْلاً بِك في نَيْسَب. أَنا رَفِيق، أَمْشِي مَعَك عَلى طَرِيقِ يَوْمِك.", "Welcome to Naysab. I am Rafiq, and I walk your day with you."),
 "try": ("هَكَذا يَبْدُو صَوْتِي. اِسْأَلْنِي، وأَنا أُجِيب.", "This is how I sound. Ask me, and I will answer."),
 "day": ("أَحْسَنْت! اِكْتَمَلَ يَوْمُك كُلُّه.", "Well done! Your whole day is complete."),
 "goal": ("مَبْرُوك، وَصَلْت إِلى هَدَفِك.", "Congratulations, you reached your goal."),
 "open": ("تَمَّ التَّفْعِيل. طَرِيقُك مَفْتُوح.", "Activated. Your road is open."),
 "push": ("الإِشْعاراتُ تَعْمَل. سَأُذَكِّرُك في مَوْعِدِك.", "Notifications are on. I will remind you on time."),
 "am": ("أَذْكارُ الصَّباح. دَقائِقُ قَلِيلَةٌ تَحْفَظُ يَوْمَك.", "Morning adhkar. A few minutes for your day."),
 "pm": ("أَذْكارُ المَساء. دَقائِقُ قَلِيلَةٌ وتَطْمَئِنّ.", "Evening adhkar. A few calm minutes."),
 "sl": ("أَذْكارُ النَّوم. ثُمَّ نَمْ بِسَلام.", "Sleep adhkar, then rest in peace."),
 **{f"wudu-{k}": (f"حانَ وَقْتُ صَلاةِ {a}. هَلْ تَوَضَّأْت؟", f"It is time for {e}. Do you have wudu?") for k, (a, e) in P.items()},
 **{f"pray-{k}": (f"صَلاةُ {a}. هَلْ صَلَّيْت؟", f"{e}. Did you pray?") for k, (a, e) in P.items()},
}
# مقطع الدخول: بالترتيب نفسه في tools/guide.py
G = {
 "g1": ("اُكْتُبْ بَرِيدَك، ثُمَّ أَرْسِلْ رَمْزَ الدُّخُول.", "Type your email, then send the code."),
 "g2": ("اِفْتَحْ رِسالَتَك، واِنْسَخِ الرَّمْز.", "Open your email and copy the code."),
 "g3": ("اُكْتُبِ الرَّمْزَ هُنا، فَتَدْخُلُ بِلا كَلِمَةِ سِرّ.", "Type the code here. No password needed."),
 "g4": ("أَوْ بِضَغْطَةٍ واحِدَة، بِحِسابِك في جُوجِل.", "Or one tap with your Google account."),
 "g5": ("وَصَلْت. هَذا أَوَّلُ يَوْمٍ لَك عَلى الطَّرِيق.", "You are in. Day one on your road."),
 "g6": ("لِلإِضافَة، اِضْغَطْ رَفِيق ضَغْطَةً طَوِيلَة.", "To add, press and hold Rafiq."),
 "g7": ("اِخْتَرْ ما تُضِيفُه. اُكْتُبْ، أَوْ تَكَلَّم.", "Pick what to add. Type it, or say it."),
 "g8": ("اُكْتُبْ كَما تَتَكَلَّم، فَأَعْرِفُ اليَوْمَ والوَقْت.", "Write the way you speak. I read the day and time."),
 "g9": ("صارَتْ في مَهامِّك، وعَلى طَرِيقِ يَوْمِك.", "Now it is in your tasks, and on your road."),
}
if __name__ == "__main__":
    out = os.path.join(R, "web/public/voice"); tmp = "/tmp/guide-voice"; os.makedirs(out, exist_ok=True); os.makedirs(tmp, exist_ok=True)
    for D, O in ((L, out), (G, tmp)):
        for k, v in D.items():
            for lang, t in zip(("ar", "en"), v): open(f"{O}/{lang}-{k}.mp3", "wb").write(V.speak(t, lang, 16, 0.97 if lang == "ar" else 1.0))
    print(len(L) * 2, "ملفاً", sum(os.path.getsize(f"{out}/{f}") for f in os.listdir(out)) // 1024, "KB")
