#!/bin/bash
# Installe le jeu sur un Android simulé, l'ouvre, joue un peu, coupe internet, et vérifie la mise à jour automatique.
P=com.kpakpato.jeu.essai; mkdir -p sortie; exec > >(tee sortie/rapport.txt) 2>&1
vue() { adb exec-out screencap -p > "sortie/$1.png"; }
ouvrir() { adb shell am force-stop $P; adb logcat -c; adb shell am start -W -n $P/com.kpakpato.jeu.MainActivity | grep -E 'Status|TotalTime'; sleep "$1"; adb logcat -d -s Kpakpato:I AndroidRuntime:E ActivityManager:I ActivityTaskManager:I WindowManager:E DEBUG:F | grep -E 'Kpakpato|kpakpato|FATAL|Exception|at com' | cut -c1-240 | tail -25; adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|ResumedActivity'; }
adb shell settings put secure immersive_mode_confirmations confirmed
sleep 90 # les services Google finissent de se mettre à jour
adb install -r kpakpato-essai.apk
echo "== première ouverture"; ouvrir 25; vue 1_accueil
echo "== deuxième ouverture : la nouveauté reçue doit s'afficher"; ouvrir 18; vue 2_accueil
adb shell input tap 540 1750; sleep 5; vue 3_partie
adb shell input tap 300 700; sleep 2; vue 3b_partie
adb shell input keyevent BACK; sleep 2; vue 4_retour
adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1; sleep 4; vue 5_paysage; adb shell settings put system user_rotation 0
echo "== sans internet"; adb shell svc wifi disable; adb shell svc data disable; ouvrir 15; vue 6_sans_internet
adb shell pidof $P && echo "ok : le jeu tourne" || echo "NON : le jeu est arrêté"
exit 0
# essai 5
