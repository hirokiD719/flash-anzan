# BGM を作る。譜面（下の SONGS）を、ドラム・ベース・ギター・ホーン・シンセ・声で演奏して music/*.mp3 に書き出す。曲はすべてオリジナル。
#   python3 tools/music.py [曲の名前 …]
# 書きかた: 1小節は16マス。chords は1小節に1つ。lead は「音の名前.長さ」（「-」は休み）で、1小節の合計が16。
# kick / snare / hat などは x の所で鳴る（o: 長いハイハット）。bass は 0=根音 3 5 7 8=オクターブ上 1=次の音の半音下、「-」はのばす、「.」は休み。
# gtr は x=短くきざむ X=のばす c=「チャッ」。form は演奏の順番で、+ を付けると、ハモリや楽器が増える。
import sys, os, json, re
from functools import lru_cache
from multiprocessing import Pool
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sounds import *
import sounds as sd
ROCK = dict(kick='x...x...x...x...', snare='....x.......x..x', hat='x.x.x.x.x.x.x.x.')
PUNK = dict(kick='x..x..x.x..x..x.', snare='....x.......x...', hat='x.x.x.x.x.x.x.xo')
FAST = dict(kick='x.....x.x.....x.', snare='....x.......x...', hat='x.x.x.x.x.x.x.x.')
DISCO = dict(kick='x...x...x...x...', snare='....x.......x...', hat='..o...o...o...o.')
BREAK = dict(kick='x.x.......x..x..', snare='....x..x.x..x..x', hat='x.x.x.x.x.x.x.xo')
HALF = dict(kick='x.....x...x.....', snare='........x.......', hat='x.x.x.x.x.x.x.x.')
SONGS = {
 # ---- 対戦（6曲からランダム） ----
 'rock': dict(name='インクまみれロック', bpm=172, form='A B C A+ B+', gain=1, A=dict(PUNK, bass='0.0.0.0.0.0.5.1.', gtr='x.xxx.xxx.xxx.X-', voice='chant', chords='Em Em G D Em Em C B7',
   lead='e5.3 g5.3 a5.2 b5.4 a5.2 g5.2|e5.3 d5.3 e5.6 -.4|d5.3 g5.3 b5.2 d6.4 b5.2 g5.2|a5.6 f#5.2 d5.4 -.4|e5.3 g5.3 a5.2 b5.4 d6.2 b5.2|a5.3 g5.3 e5.6 g5.4|c6.3 b5.3 g5.2 e5.4 g5.4|b5.4 a5.4 f#5.4 d#5.4'),
  B=dict(ROCK, hat='o...o...o...o...', bass='0.0.0.0.8.0.5.1.', gtr='X-----X-----X---', voice='synth', harm=1, pad=1, hey='............x...', chords='C D Em Em C D G B7',
   lead='e5.2 g5.4 c6.6 g5.4|a5.2 f#5.4 d6.6 a5.4|b5.6 g5.2 e5.4 g5.4|b5.8 -.8|e5.2 g5.4 c6.6 d6.4|a5.2 d6.4 f#5.6 a5.4|g5.4 b5.4 d6.4 b5.4|d#6.6 b5.6 a5.4'),
  C=dict(HALF, clap=1, bass='0-..3-0-5-0-....', gtr='', voice='gtrlead', hey='x.......x.......', chords='Em Em Em Em Am Am B7 B7',
   lead='e4.2 -.2 g4.2 e4.2 a4.2 e4.2 bb4.2 a4.2|g4.2 e4.2 -.4 d4.2 e4.2 -.4|e4.2 -.2 g4.2 e4.2 a4.2 e4.2 b4.2 d5.2|e5.6 d5.2 b4.4 -.4|a4.2 -.2 c5.2 a4.2 d5.2 a4.2 eb5.2 d5.2|c5.2 a4.2 -.4 g4.2 a4.2 -.4|b4.4 d#5.4 f#5.4 a5.4|b5.8 a5.4 f#5.4')),
 'ska': dict(name='ゴーグルスカ', bpm=184, form='A B C A+ B+', gain=1, A=dict(FAST, bass='0...5...8...5.1.', gtr='..x...x...x...x.', voice='brass', harm=1, chords='G Em C D G Em C D7',
   lead='g4.2 b4.2 d5.2 g5.4 d5.2 e5.2 d5.2|b4.4 g4.2 b4.2 e5.6 -.2|c5.2 e5.2 g5.2 e5.4 c5.2 d5.2 e5.2|f#5.4 d5.2 a4.2 d5.6 -.2|g4.2 b4.2 d5.2 g5.4 a5.2 b5.4|g5.4 e5.2 b4.2 g5.6 -.2|e5.2 g5.2 c6.2 g5.4 e5.2 g5.4|f#5.2 e5.2 d5.2 c5.2 a4.4 -.4'),
  B=dict(PUNK, bass='0.0.0.0.8.8.5.1.', gtr='X-X-X-X-X-X-X-X-', voice='chant', brass=1, chords='C D Bm Em Am D G G7',
   lead='e5.6 g5.6 e5.4|f#5.6 a5.6 f#5.4|d5.4 f#5.4 b5.6 a5.2|g5.8 e5.4 -.4|c5.4 e5.4 a5.6 g5.2|f#5.4 a5.4 d6.6 c6.2|b5.4 g5.4 d5.4 b4.4|g5.2 g5.2 f5.2 d5.2 b4.4 -.4'),
  C=dict(FAST, snare='', rim='....x.......x...', bass='0...5...8...5...', gtr='..x...x...x...x.', voice='organ', hey='..............x.', chords='Em Em Am Am B7 B7 Em D7',
   lead='e5.2 -.2 e5.2 d5.2 e5.2 g5.2 e5.4|b4.2 -.2 b4.2 a4.2 b4.2 d5.2 b4.4|c5.2 -.2 c5.2 b4.2 c5.2 e5.2 a5.4|g5.2 e5.2 c5.2 a4.2 e5.4 -.4|d#5.2 -.2 d#5.2 f#5.2 a5.4 f#5.4|b5.2 a5.2 f#5.2 d#5.2 b4.4 -.4|e5.4 g5.4 b5.8|a5.4 f#5.4 d5.4 c5.4')),
 'neon': dict(name='ヨルノネオン', bpm=130, form='A B C B+', gain=1, A=dict(DISCO, clap=1, bass='0.8.0.8.0.8.0.8.', stab='..x..x....x..x..', arp=1, voice='synth', pad=1, chords='Dbmaj7 Eb Fm Fm Dbmaj7 Eb Cm7 Fm',
   lead='f5.3 ab5.3 c6.4 bb5.2 ab5.4|g5.3 bb5.3 eb5.6 -.4|ab5.3 g5.3 f5.4 c5.2 f5.4|-.4 c5.2 eb5.2 f5.2 g5.2 ab5.4|f5.3 ab5.3 c6.4 db6.2 c6.4|bb5.3 g5.3 eb5.4 g5.2 bb5.4|eb5.3 g5.3 bb5.4 g5.2 eb5.4|f5.8 -.8'),
  B=dict(DISCO, clap=1, hat='x.o.x.o.x.o.x.oo', bass='0..00.8.0..00.8.', stab='X-----X-----X---', arp=1, voice='chant', harm=1, chords='Bbm7 Eb Abmaj7 Dbmaj7 Bbm7 C7 Fm Fm',
   lead='db5.2 f5.2 ab5.4 f5.2 db5.2 f5.4|eb5.2 g5.2 bb5.4 g5.2 eb5.2 g5.4|c5.2 eb5.2 ab5.4 g5.2 eb5.2 c5.4|f5.6 ab5.6 c6.4|db6.4 bb5.4 f5.4 ab5.4|g5.4 e5.4 c5.4 e5.4|f5.2 ab5.2 c6.4 ab5.2 f5.2 c5.4|f5.8 -.8'),
  C=dict(HALF, clap=1, bass='0-----8-..0-5-..', pad=1, voice='bell', chords='Fm Fm Db Db Bbm Bbm C7 C7',
   lead='f4.2 c5.2 f5.2 ab5.2 g5.2 f5.2 c5.2 ab4.2|f4.2 c5.2 f5.2 g5.2 ab5.2 g5.2 f5.2 c5.2|db5.2 f5.2 ab5.2 c6.2 bb5.2 ab5.2 f5.2 db5.2|f5.2 ab5.2 db6.4 c6.2 ab5.2 f5.4|bb4.2 db5.2 f5.2 bb5.2 ab5.2 f5.2 db5.2 bb4.2|db5.2 f5.2 bb5.4 c6.2 bb5.2 f5.4|c5.2 e5.2 g5.2 c6.2 bb5.2 g5.2 e5.2 c5.2|e5.4 g5.4 bb5.4 c6.4')),
 'brk': dict(name='ペンキブレイク', bpm=168, form='A B C A+ B+', gain=1, A=dict(BREAK, bass='0-..0-.0..8.5.1.', stab='x.....x.........', voice='chant', gtr='....c..c....c..c', chords='Dm Dm F G Dm Dm Bb A7',
   lead='d5.2 d5.1 -.1 f5.2 d5.2 a5.3 g5.3 f5.2|d5.2 c5.2 a4.2 c5.2 d5.4 -.4|f5.2 f5.1 -.1 a5.2 f5.2 c6.3 a5.3 f5.2|g5.2 b5.2 d6.2 b5.2 g5.4 -.4|d5.2 d5.1 -.1 f5.2 d5.2 a5.3 g5.3 a5.2|c6.2 a5.2 g5.2 f5.2 d5.4 -.4|bb5.3 a5.3 f5.2 d5.4 f5.4|e5.4 g5.4 c#5.4 a4.4'),
  B=dict(BREAK, kick='x..x..x...x..x..', bass='0.0.8.0.0.0.8.1.', gtr='X-----X-----X-x.', voice='organ', harm=1, pad=1, hey='....x...........', chords='Bb C Dm Dm Gm A7 Dm Dm',
   lead='d5.4 f5.4 bb5.6 a5.2|g5.4 e5.4 c6.6 bb5.2|a5.6 f5.2 d5.4 f5.4|a5.8 -.8|g5.4 bb5.4 d6.6 c6.2|c#6.4 a5.4 e5.4 g5.4|f5.3 e5.3 d5.2 a4.4 d5.4|d5.8 -.8'),
  C=dict(HALF, hat='xxxxxxxxxxxxxxxx', bass='0--0--3-0-5-0-6-', voice='gtrlead', stab='........x.......', chords='Dm Dm Dm Dm Gm Gm A7 A7',
   lead='d4.3 d4.3 f4.2 d4.2 g4.2 d4.2 ab4.2|g4.3 f4.3 d4.2 c4.2 d4.2 -.4|d4.3 d4.3 f4.2 d4.2 g4.2 a4.2 c5.2|d5.8 c5.4 a4.4|g4.3 g4.3 bb4.2 g4.2 c5.2 g4.2 db5.2|c5.3 bb4.3 g4.2 f4.2 g4.2 -.4|a4.4 c#5.4 e5.4 g5.4|a5.8 g5.4 e5.4')),
 'funk': dict(name='ゲリラファンク', bpm=118, swing=.14, form='A B A+ C B+', gain=1, A=dict(kick='x..x......x..x..', snare='....x..x.x..x...', hat='xxxxxxxxxxxxxxxo', clap=1, slap=1, bass='0..0.80..0.75.1.', gtr='cc.xccx.cc.xc.x.', voice='chant', chords='Am7 D9 Am7 D9 Fmaj7 E7 Am7 G9',
   lead='a4.2 c5.1 d5.1 -.2 e5.2 g5.2 e5.2 d5.2 c5.2|d5.3 c5.1 a4.2 -.2 f#4.2 a4.2 c5.4|a4.2 c5.1 d5.1 -.2 e5.2 a5.2 g5.2 e5.2 d5.2|f#5.3 e5.1 d5.2 -.2 c5.2 a4.2 -.4|c5.3 c5.1 e5.2 a5.2 g5.2 e5.2 c5.4|b4.2 d5.2 g#4.2 b4.2 e5.4 -.4|a5.2 g5.1 e5.1 -.2 d5.2 e5.2 d5.2 c5.2 a4.2|b4.2 d5.2 f5.2 d5.2 g5.4 -.4'),
  B=dict(kick='x..x..x...x..x..', snare='....x.......x..x', hat='x.xxx.xxx.xxx.xo', clap=1, slap=1, bass='0.0.8..00.8.5.1.', gtr='..x..x....x..xcc', voice='brass', harm=1, pad=1, chords='Fmaj7 G9 Em7 Am7 Fmaj7 G9 Am7 E7',
   lead='e5.6 c5.2 a4.4 c5.4|d5.6 b4.2 g5.4 f5.4|e5.3 d5.1 b4.2 g4.2 b4.4 d5.4|c5.6 e5.2 a5.4 -.4|a5.6 g5.2 e5.4 c5.4|b5.6 a5.2 g5.4 d5.4|e5.2 g5.2 a5.4 c6.4 a5.4|g#5.4 e5.4 d5.4 b4.4'),
  C=dict(kick='x.....x...x.....', snare='....x.......x...', hat='x.x.x.x.x.x.x.x.', slap=1, bass='08.03.5.78.75310', stab='x...............', voice='organ', hey='............x.x.', chords='Am7 Am7 Am7 Am7 D9 D9 E7 E7',
   lead='-.8 e5.2 d5.2 c5.2 a4.2|-.16|-.8 g5.2 e5.2 d5.2 c5.2|-.8 a4.4 c5.4|-.8 f#5.2 e5.2 c5.2 a4.2|-.8 c5.4 d5.4|e5.4 d5.4 b4.4 g#4.4|e5.2 e5.2 -.4 e5.2 e5.2 -.4')),
 'clash': dict(name='ケンカ上等ブラス', bpm=162, form='A B C A+ B+', old='clash', gain=1, gA='..x...x...x...x.', gB='X---X-x.X---X-x.', vA='brass', vB='synth', hA=1),
 # ---- そのほか ----
 'menu': dict(name='', bpm=106, swing=.16, form='A B A+ B+', old='menu', gain=.8, vA='organ', vB='bell', gA='cc.xccx.cc.xc.x.', gB='', slap=1, pB=1),
 'battle': dict(name='', bpm=150, form='A B C A+ B+', old='battle', gain=1, vA='synth', vB='brass', gA='x.xxx.xxx.xxx.X-', gB='X-----X-----X---', hB=1, pB=1),
 'boss': dict(name='', bpm=154, form='A B C A+ B+', old='boss', gain=1, vA='brass', vB='gtrlead', gA='x.xx.xx.x.xx.xX-', gB='X-----X-----X---', hA=1, pB=1),
 'king': dict(name='', bpm=172, form='A B C A+ B+', old='king', gain=1, vA='organ', vB='brass', gA='x.xxx.xxx.xxx.X-', gB='X-------X-------', hA=1, hB=1, pA=1, pB=1),
 'dungeon': dict(name='', bpm=122, swing=.18, form='A B C A+ B+', old='dungeon', gain=.85, vA='pluck', vB='synth', gA='....c..x....c...', gB='..x..x....x..x..', slap=1, pB=1),
 'calm': dict(name='', bpm=88, swing=.1, form='A A+', old='calm', gain=.6, vA='bell', gA='', pA=1),
 'clean': dict(name='', bpm=162, form='A B A+ B+', old='clean', gain=.9, vA='pluck', vB='brass', gA='..x...x...x...x.', gB='..x...x...x...x.', hB=1),
 'school': dict(name='', bpm=104, swing=.12, form='A B A+', gain=.62,      # 夜の学校
  A=dict(kick='x.......x.x.....', snare='', rim='....x.......x..x', hat='x.x.x.x.x.x.x.x.', bass='0---5-..0---5-1.', gtr='', voice='bell', chords='Am E7 Am Dm G C F E7',
   lead='a4.2 c5.2 e5.2 a5.2 g#5.4 e5.4|g#4.2 b4.2 e5.2 d5.2 b4.6 -.2|a4.2 c5.2 e5.2 a5.2 c6.4 b5.2 a5.2|f5.4 d5.2 f5.2 a5.6 -.2|g5.3 f5.1 d5.2 b4.2 g5.4 f5.4|e5.3 d5.1 c5.2 g4.2 e5.6 -.2|f5.2 e5.2 d5.2 c5.2 a4.4 f5.4|e5.2 d5.2 b4.2 g#4.2 e4.4 -.4'),
  B=dict(kick='x.....x.x.....x.', snare='', rim='....x..x....x...', hat='x.x.x.x.x.x.x.xo', bass='0-..8-..5-..8-1.', gtr='', voice='pluck', pad=1, chords='Dm Am E7 Am F G C E7',
   lead='d5.2 f5.2 a5.4 f5.2 d5.2 a4.4|c5.2 e5.2 a5.4 e5.2 c5.2 a4.4|b4.2 d5.2 g#5.4 e5.2 d5.2 b4.4|c5.4 b4.2 c5.2 a4.6 -.2|a5.4 f5.2 c5.2 f5.4 a5.4|b5.4 g5.2 d5.2 g5.4 b5.4|c6.3 b5.1 g5.2 e5.2 c5.4 e5.4|g#5.4 b5.2 g#5.2 e5.6 -.2')),
 'park': dict(name='', bpm=132, swing=.1, form='A B A+ B+', gain=.66,      # 止まった遊園地
  A=dict(kick='x.......x.......', snare='', rim='....x.......x...', hat='..x...x...x...x.', bass='0-..5-..0-..5-1.', stab='....x.......x...', gtr='', voice='organ', chords='C G7 Am Em F C D7 G7',
   lead='g5.2 e5.2 c5.2 e5.2 g5.4 c6.4|b5.2 g5.2 f5.2 d5.2 b4.4 g4.4|a4.2 c5.2 e5.2 a5.2 g5.2 e5.2 c5.4|b4.2 e5.2 g5.2 b5.2 g5.6 -.2|a5.3 g5.1 f5.2 a5.2 c6.4 a5.4|g5.3 f5.1 e5.2 g5.2 c6.4 -.4|f#5.2 a5.2 d6.2 a5.2 c6.2 a5.2 f#5.4|g5.2 f5.2 d5.2 b4.2 g4.4 -.4'),
  B=dict(kick='x.....x.x.......', snare='', rim='....x.......x..x', hat='x.x.x.x.x.x.x.x.', bass='0---5---8---5-1-', gtr='', voice='bell', pad=1, arp=1, chords='Am Em F C Dm Am E7 G7',
   lead='c6.4 b5.2 a5.2 e5.6 -.2|b5.4 g5.2 e5.2 b4.6 -.2|a5.4 g5.2 f5.2 c5.4 f5.4|e5.4 g5.4 c6.6 -.2|d6.4 c6.2 a5.2 f5.4 a5.4|c6.4 b5.2 a5.2 e5.6 -.2|g#5.4 b5.4 e6.4 d6.4|d6.2 b5.2 g5.2 f5.2 d5.4 g4.4')),
 'box': dict(name='', bpm=92, swing=.08, form='A B A+', gain=.62,      # おもちゃ箱の国
  A=dict(kick='x...............', snare='', rim='........x.......', hat='....x.......x...', bass='0-------5-------', gtr='', voice='bell', pad=1, chords='C Em F C Am Em F G7',
   lead='e5.4 g5.4 c6.6 b5.2|b5.4 g5.4 e5.6 -.2|a5.4 c6.4 a5.4 f5.4|g5.4 e5.4 c5.6 -.2|c6.4 b5.2 a5.2 e5.4 a5.4|g5.4 b5.4 e5.6 -.2|f5.4 a5.4 g5.2 f5.2 e5.2 d5.2|d5.4 f5.4 g5.6 -.2'),
  B=dict(kick='x.......x.......', snare='', rim='....x.......x...', hat='x...x...x...x...', bass='0---5---8---5---', gtr='', voice='pluck', pad=1, arp=1, chords='F G Em Am Dm G7 C C7',
   lead='a5.4 c6.4 a5.2 g5.2 f5.4|b5.4 g5.2 a5.2 b5.4 d6.4|g5.4 b5.2 g5.2 e5.6 -.2|c6.4 b5.2 a5.2 e5.4 a5.4|f5.4 a5.2 f5.2 d5.4 a5.4|g5.2 f5.2 d5.2 b4.2 g4.4 g5.4|e5.4 g5.2 e5.2 c5.6 -.2|e5.4 g5.4 a#5.4 g5.4')),
 'dawn': dict(name='', bpm=112, swing=.1, form='A B A+ B+', gain=.78,      # 朝・エンドロール
  A=dict(kick='x.....x.x.......', snare='....x.......x...', hat='x.x.x.x.x.x.x.x.', bass='0-..0-5-8-..5-3.', gtr='..x...x...x...x.', voice='pluck', pad=1, chords='C G Am F C G F G7',
   lead='e5.4 g5.2 a5.2 g5.4 c6.4|d6.4 b5.2 g5.2 d5.6 -.2|c6.4 a5.2 c6.2 e6.4 c6.4|a5.4 f5.2 a5.2 c6.6 -.2|e5.4 g5.2 a5.2 g5.4 c6.4|d6.4 b5.2 d6.2 g6.6 -.2|f6.2 e6.2 d6.2 c6.2 a5.4 c6.4|d6.4 b5.4 g5.6 -.2'),
  B=dict(kick='x...x...x...x...', snare='....x.......x..x', clap=1, hat='x.xxx.xxx.xxx.xx', bass='0.0.8.0.5.5.8.5.', gtr='x..x..x.x..x..x.', voice='brass', harm=1, pad=1, chords='F G Em Am F G C C',
   lead='a5.4 c6.4 f6.4 e6.2 c6.2|d6.6 b5.2 g5.4 b5.4|e6.4 d6.2 b5.2 g5.4 e5.4|a5.4 c6.2 b5.2 a5.6 -.2|a5.4 c6.4 f6.4 e6.2 c6.2|d6.4 g6.4 d6.2 b5.2 g5.4|c6.6 g5.2 e5.4 g5.4|c6.8 -.8')),
 'mama': dict(name='', bpm=96, form='A A+', old='mama', gain=.7, vA='pluck', gA=''),
}
OLD = json.loads(r'''{
"menu": {"parts": [{"kick": "x..x..x...x.....", "snare": "....x.......x...", "hat": "x.xxx.x.x.xxx.xo", "bass": "0--0..5.8-7.5.1.", "stab": "..x...x...x..x..", "clap": true, "chords": "Dm9 G9 Cmaj7 Am7 Dm9 G9 Em7 A7", "lead": "a4.3 c5.1 d5.2 -.2 f5.2 e5.2 d5.2 c5.2|d5.4 -.2 b4.2 a4.2 b4.2 -.4|g4.3 b4.1 c5.2 -.2 e5.2 d5.2 c5.2 b4.2|c5.6 -.2 a4.2 g4.2 a4.4|a4.3 c5.1 d5.2 -.2 f5.2 g5.2 f5.2 e5.2|d5.2 b4.2 -.2 g4.2 a4.2 b4.2 d5.4|e5.3 d5.1 b4.2 -.2 g4.2 b4.2 d5.4|c#5.6 -.2 e5.2 c#5.2 a4.2 -.2"}, {"kick": "x.....x...x.....", "snare": "....x.......x...", "hat": "x.x.x.x.x.x.x.xo", "bass": "0-----5-8---5-1-", "stab": "X-----..x.......", "voice": "bell", "chords": "Fmaj7 Em7 Dm7 Cmaj7 Bbmaj7 Am7 Gm7 A7", "lead": "c5.2 a4.2 f4.2 a4.2 c5.4 e5.4|d5.2 b4.2 g4.2 b4.2 d5.6 -.2|a4.2 f4.2 d4.2 f4.2 a4.4 c5.4|b4.2 g4.2 e4.2 g4.2 c5.6 -.2|d5.3 c5.1 a4.2 -.2 f4.2 a4.2 d5.4|c5.3 a4.1 g4.2 -.2 e4.2 g4.2 c5.4|bb4.3 a4.1 g4.2 -.2 bb4.2 d5.2 f5.4|e5.4 c#5.4 g4.2 a4.2 -.4"}]},
"battle": {"parts": [{"kick": "x...x...x...x...", "snare": "....x.......x..x", "hat": "x.x.x.x.x.x.x.x.", "bass": "0.0.8.0.0.7.8.1.", "stab": "..x...x...x...x.", "hey": "............x...", "chords": "Em Em G A Em Em C D", "lead": "e5.2 e5.1 -.1 d5.2 e5.2 g5.2 e5.2 d5.2 b4.2|-.2 a4.2 b4.2 d5.2 b4.4 -.4|d5.2 d5.1 -.1 b4.2 d5.2 g5.2 d5.2 b4.2 g4.2|a4.2 c#5.2 e5.2 g5.2 a5.4 -.4|e5.2 e5.1 -.1 d5.2 e5.2 g5.2 a5.2 b5.2 g5.2|a5.3 g5.3 e5.2 d5.2 e5.2 -.4|g5.3 e5.3 c5.2 e5.2 g5.2 c6.4|a5.3 f#5.3 d5.2 f#5.2 a5.2 d6.4"}, {"kick": "x..x..x.x..x..x.", "snare": "....x.......x...", "hat": "xxx.xxx.xxx.xxxo", "bass": "0-0.0-0.8-8.5-1.", "stab": "X--...X--...x.x.", "voice": "brass", "clap": true, "chords": "Am C G B7 Am C D B7", "lead": "c5.6 b4.2 a4.4 e5.4|g5.6 e5.2 c5.4 e5.4|d5.6 b4.2 g4.4 b4.4|d#5.4 f#5.4 a5.4 -.4|c5.3 c5.3 c5.2 e5.3 e5.3 c5.2|g5.3 g5.3 e5.2 c6.3 b5.3 g5.2|a5.3 a5.3 f#5.2 d5.3 f#5.3 a5.2|b5.6 a5.2 f#5.2 d#5.2 b4.4"}]},
"clash": {"parts": [{"kick": "x...x...x...x...", "snare": "..x...x...x...x.", "hat": "x.xxx.xxx.xxx.xx", "bass": "0-0-5-0-8-0-5-1-", "stab": "..x...x...x...x.", "chords": "Am F G Em Am F G E7", "lead": "a4.2 c5.2 e5.2 a5.4 g5.2 e5.4|f5.4 e5.2 c5.4 a4.2 c5.4|d5.4 b4.2 g4.4 b4.2 d5.4|e5.6 g5.2 b4.4 -.4|a4.2 c5.2 e5.2 a5.4 b5.2 c6.4|a5.4 f5.2 c5.4 f5.2 a5.4|b5.4 g5.2 d5.4 g5.2 b5.4|g#5.4 e5.4 b4.4 g#4.4"}, {"kick": "x...x...x...x...", "snare": "....x.......x..x", "hat": "x.x.x.x.x.x.x.x.", "bass": "0.00..0.8.00..1.", "stab": "x.x.......x.x...", "voice": "synth", "hey": "x.......x.......", "clap": true, "chords": "Dm Am Dm E7 F G Am E7", "lead": "d5.1 -.1 d5.1 -.1 f5.2 a5.2 -.2 a5.2 f5.2 d5.2|e5.1 -.1 e5.1 -.1 a5.2 c6.2 -.2 c6.2 a5.2 e5.2|d5.1 -.1 d5.1 -.1 f5.2 a5.2 -.2 a5.2 f5.2 d5.2|b4.2 d5.2 e5.2 g#5.2 b5.6 -.2|a5.6 g5.2 f5.4 c5.4|b5.6 a5.2 g5.4 d5.4|c6.6 b5.2 a5.4 e5.4|g#5.4 b5.4 e5.2 d5.2 b4.2 g#4.2"}]},
"boss": {"parts": [{"kick": "x..x..x.x..x..x.", "snare": "....x.......x...", "hat": "x.x.x.x.x.x.x.x.", "bass": "0-0.0-0.0-0.3-1.", "stab": "X--.......X--...", "chords": "Cm Cm Ab G7 Cm Cm Fm G7", "lead": "c4.2 c4.1 -.1 eb4.2 c4.2 f#4.2 f4.2 eb4.2 c4.2|-.4 g4.2 f#4.2 f4.2 eb4.2 c4.4|ab4.4 c5.2 eb5.6 d5.2 c5.2|b4.6 d5.2 f5.2 d5.2 b4.4|c4.2 c4.1 -.1 eb4.2 c4.2 f#4.2 f4.2 eb4.2 c4.2|-.4 c5.2 b4.2 bb4.2 ab4.2 g4.4|f4.2 ab4.2 c5.2 f5.6 eb5.4|d5.4 b4.4 g4.4 b4.4"}, {"kick": "x...x...x...x...", "snare": "....x.......x..x", "hat": "xxxxxxxxxxxxxxxo", "bass": "0.0.0.0.8.8.5.1.", "stab": "..x...x...x...x.", "voice": "synth", "chords": "Ab Bb Cm Cm Ab Bb G7 G7", "lead": "c5.6 eb5.6 ab5.4|bb4.6 d5.6 f5.4|g5.6 eb5.2 c5.8|-.4 c5.2 d5.2 eb5.2 f5.2 g5.4|ab5.6 g5.2 eb5.4 c5.4|f5.6 d5.2 bb4.4 d5.4|g5.3 f5.3 d5.2 b4.3 d5.3 f5.2|g5.2 g5.2 g5.2 g5.2 ab5.4 g5.4"}]},
"king": {"parts": [{"kick": "x...x...x...x...", "snare": "....x..x....x.xx", "hat": "x.xxx.xxx.xxx.xx", "bass": "0.000.000.008.1.", "stab": "X-----..X-----..", "chords": "Dm Bb Gm A7 Dm Bb C A7", "lead": "d5.4 a4.2 d5.2 f5.4 e5.2 d5.2|bb5.6 a5.2 f5.4 d5.4|g5.4 d5.2 g5.2 bb5.4 a5.2 g5.2|a5.8 e5.4 c#5.4|d5.4 a4.2 d5.2 f5.4 g5.2 a5.2|bb5.6 c6.2 d6.4 bb5.4|c6.6 bb5.2 g5.4 e5.4|a5.4 g5.2 e5.2 c#5.4 a4.4"}, {"kick": "x...x...x...x...", "snare": "....x.......x..x", "hat": "x.x.x.x.x.x.x.x.", "bass": "0-0-8-0-5-0-8-1-", "stab": "..x...x...x...x.", "voice": "brass", "clap": true, "hey": "........x.......", "chords": "F C Bb A7 Gm Dm Edim A7", "lead": "a5.6 c6.2 f5.8|g5.6 c6.2 e5.8|f5.6 bb5.2 d5.4 f5.4|e5.4 g5.4 a5.8|bb5.2 a5.2 g5.2 d5.2 g5.2 a5.2 bb5.4|a5.2 g5.2 f5.2 d5.2 f5.2 g5.2 a5.4|g5.2 f5.2 e5.2 bb4.2 e5.2 f5.2 g5.4|a5.2 b5.2 c#6.2 a5.2 e6.4 c#6.4"}]},
"dungeon": {"parts": [{"kick": "x.....x..x......", "snare": "....x.......x...", "hat": "x..xx..xx..xx..x", "bass": "0...8..0..5.7.1.", "stab": "......x.......x.", "chords": "Bm7 Bm7 G F#7 Bm7 Bm7 Em7 F#7", "lead": "b4.1 -.1 d5.1 -.1 f#5.1 -.3 e5.1 -.1 d5.1 -.1 b4.2 -.2|-.4 a#4.1 -.1 b4.1 -.1 d5.1 -.1 c#5.1 -.1 b4.2 -.2|g4.1 -.1 b4.1 -.1 d5.1 -.3 g5.2 f#5.2 d5.2 b4.2|c#5.2 -.2 a#4.2 -.2 f#4.2 e4.2 -.4|b4.1 -.1 d5.1 -.1 f#5.1 -.3 g5.2 f#5.2 e5.2 d5.2|c#5.2 d5.2 -.2 b4.2 f#4.4 -.4|e5.3 g5.1 b5.2 -.2 a5.2 g5.2 e5.4|f#5.2 e5.2 c#5.2 a#4.2 f#4.4 -.4"}, {"kick": "x...x...x...x...", "snare": "....x.......x..x", "hat": "x.x.x.x.x.x.x.xo", "bass": "0..08..00..08.1.", "stab": "x..x......x..x..", "voice": "whistle", "clap": true, "chords": "Em7 Bm7 F#7 Bm7 G A F#7 F#7", "lead": "g5.8 f#5.4 e5.4|f#5.8 d5.8|e5.6 c#5.2 a#4.8|d5.4 c#5.4 b4.8|b4.6 d5.2 g5.8|a5.6 g5.2 e5.8|f#5.4 g5.2 f#5.2 e5.4 c#5.4|a#4.4 c#5.4 f#5.8"}]},
"calm": {"parts": [{"kick": "x.....x.x.....x.", "snare": "", "rim": "...x..x...x..x..", "hat": "x.x.x.x.x.x.x.x.", "bass": "0-----5-8-----5-", "stab": "..x..x....x..x..", "chords": "Fmaj7 Dm7 Gm7 C7 Am7 Dm7 Gm7 C7", "lead": "c5.4 a4.2 c5.2 e5.6 -.2|d5.4 c5.2 a4.2 f4.6 -.2|bb4.4 a4.2 g4.2 d5.6 -.2|c5.4 bb4.2 g4.2 e4.6 -.2|e5.4 c5.2 e5.2 g5.6 -.2|f5.4 e5.2 d5.2 a4.6 -.2|bb4.2 d5.2 f5.4 d5.4 bb4.4|c5.6 e5.2 g5.4 -.4"}]},
"clean": {"parts": [{"kick": "x.......x.......", "snare": "....x.......x...", "hat": "x.x.x.x.x.x.x.x.", "bass": "0...5...0...5.1.", "stab": "....x.......x...", "chords": "C C F G7 C Am D7 G7", "lead": "g4.2 c5.2 e5.2 c5.2 g5.2 e5.2 c5.4|e5.2 d5.2 c5.2 d5.2 e5.4 g4.4|a4.2 c5.2 f5.2 c5.2 a5.2 f5.2 c5.4|b4.2 d5.2 g5.2 f5.2 d5.4 b4.4|g4.2 c5.2 e5.2 c5.2 g5.2 e5.2 c5.4|a5.2 g5.2 e5.2 c5.2 a4.4 c5.4|f#5.4 d5.2 f#5.2 a5.4 c5.4|b4.2 d5.2 f5.2 d5.2 g5.4 -.4"}, {"kick": "x...x...x...x...", "snare": "....x.......x..x", "hat": "x.x.x.x.x.x.x.x.", "bass": "0...5...8...5.1.", "stab": "..x...x...x...x.", "voice": "brass", "clap": true, "chords": "F C G7 C F C D7 G7", "lead": "f5.3 a5.1 c6.4 a5.4 f5.4|e5.3 g5.1 c6.4 g5.4 e5.4|d5.3 f5.1 b5.4 g5.4 d5.4|e5.4 c5.4 g5.8|f5.3 a5.1 c6.4 a5.2 g5.2 f5.4|e5.3 g5.1 c6.4 g5.2 f5.2 e5.4|d5.2 f#5.2 a5.2 c6.2 a5.4 f#5.4|g5.2 g5.2 a5.2 b5.2 g5.4 -.4"}]},
"mama": {"parts": [{"kick": "x.x.....x.x.....", "snare": "", "rim": "....x.......x...", "hat": "", "bass": "0---------------", "stab": "", "drone": true, "steady": true, "chords": "Cdim Cdim Bdim Bdim", "lead": "c5.1 -.3 eb5.1 -.3 f#5.1 -.3 eb5.1 -.3|c5.1 -.3 eb5.1 -.3 a5.1 -.3 f#5.1 -.3|b4.1 -.3 d5.1 -.3 f5.1 -.3 d5.1 -.3|b4.1 -.3 d5.1 -.3 g#5.1 -.3 f5.1 -.3"}]}
}''')
NOTE = dict(c=0, d=2, e=4, f=5, g=7, a=9, b=11); ACC = {'#': 1, 'b': -1, '': 0}
KIND = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), '9': (0, 4, 10, 14), 'm9': (0, 3, 10, 14), 'dim': (0, 3, 6, 9)}
def chord(s): n, a, k = re.match(r'([A-G])([#b]?)(.*)$', s).groups(); return NOTE[n.lower()] + ACC[a], KIND[k]
def melody(s):
    out = []
    for i, bar in enumerate(s.split('|')):
        at = 0; row = []
        for w in bar.split():
            n, l = w.rsplit('.', 1); l = int(l)
            if n != '-': k, a, o = re.match(r'([a-g])([#b]?)(\d)$', n).groups(); row.append((at, l, 12 * (int(o) + 1) + NOTE[k] + ACC[a]))
            at += l
        assert at == 16, (i, bar, at); out.append(row)
    return out
def section(song, k):
    if 'old' not in song: return song[k]
    p = OLD[song['old']]['parts']; i = 'AB'.find(k)
    if i >= 0 and i < len(p): return dict(p[i], voice=song['v' + k], gtr=song.get('g' + k, ''), harm=song.get('h' + k), pad=song.get('p' + k), slap=song.get('slap'))
    a = p[0]; return dict(a, **HALF, voice='bell', gtr='', stab='', pad=1, clap=1, arp=1, hey='', bass='0-----5-8---5-1-')      # C: 静かになって、また盛り上がる

# ---- 楽器 --------------------------------------------------------------
hold = lambda s, a=.004, r=.05: np.interp(T(s), [0, a, max(a + .001, s - r), s], [0, 1, 1, 0])
@lru_cache(None)
def I_kick(): return mix(.34, (0, thump(190, 48, .3, .024), 1.15), (0, click(.005, 1800), .8), (0, bp(noise(.03), 300, 1600) * dec(.03, .008), 1.2))
@lru_cache(None)
def I_snare(k): return verb(sat(mix(.3, (0, thump(290, 185, .12, .018), .8), (0, bp(noise(.28), 1500, 11000) * dec(.28, .06), 1.7), (0, bp(noise(.1), 400, 1500) * dec(.1, .025), .9)), 1.8), .3, .28, 6000, stereo=False)
@lru_cache(None)
def I_clap(): return verb(clap(), .35, .3, 6000, stereo=False)
@lru_cache(None)
def I_hat(k, o): s = .3 if o else .07; return (hp(noise(s), 7500) + metal(5300, s, (1, 1.34, 1.62, 1.93)) * .25) * dec(s, .1 if o else .018, .0006)
@lru_cache(None)
def I_tom(m): return mix(.35, (0, thump(hz(m) * 1.6, hz(m), .33, .04), 1), (0, bp(noise(.05), 400, 3000) * dec(.05, .012), .8))
@lru_cache(None)
def I_rim(): return mix(.1, (0, mar(88, .06), .7), (0, click(.004, 1500), .8))
@lru_cache(None)
def I_crash(): return crash(1.8)
@lru_cache(None)
def I_bass(m, s, slap):
    f = hz(m); t = T(s); x = osc(np.full(N(s), f), 'saw') * .7 + osc(np.full(N(s), f * 1.003), 'sq') * .35; c = (500 + 3400 * np.exp(-t / .045)) if slap else (420 + 1500 * np.exp(-t / .07))
    y = moving(x, c, 1.5, .03) * hold(s, .002, .025) * (.55 + .45 * np.exp(-t / .16)) + osc(np.full(N(s), f)) * hold(s, .003, .025) * .55
    if slap: y += mix(s, (0, click(.005, 1400), .8), (0, pluck(m + 12, s, .2), .5))
    return sat(y, 2.2)
def amp(x, d): return hp(lp(np.tanh(x * d), 4300, 3), 120) + bp(np.tanh(x * d), 900, 2400) * .35      # ひずませたギターアンプ
@lru_cache(None)
def I_power(m, s, take, mute):
    n = N(s + .03); x = sum(osc(np.full(n, hz(m + k) * (1 + .0035 * take + .0009 * j)), 'saw') for j, k in enumerate((0, 7, 12))); t = T(s + .03)[:n]
    e = np.exp(-t / (.055 if mute else .9)) * np.interp(t, [0, .002, s, s + .03], [0, 1, 1, 0]); return amp(x * e, 1.7 if mute else 3.2) * (.95 if mute else .7) + mix(s + .03, (0, bp(noise(.02), 1500, 5000) * dec(.02, .005), .5))[:n]
@lru_cache(None)
def I_strum(ms, s, up): o = np.zeros(N(s + .05)); [o.__iadd__(mix(s + .05, (i * .006, pluck(m, s, .25), .5))) for i, m in enumerate(ms[::-1] if up else ms)]; return hp(sat(o, 1.6), 260) * np.interp(T(s + .05), [0, s, s + .05], [1, 1, 0])
@lru_cache(None)
def I_chk(k): return bp(noise(.05), 1400, 6500) * dec(.05, .012) * 1.3
@lru_cache(None)
def I_stab(ms, s): t = T(s + .06); x = sum(osc(np.full(len(t), hz(m) * d), 'saw') for m in ms for d in (.996, 1.004)) / 3; return moving(x, 1100 + 3000 * np.exp(-t / .07), 1.6, .02) * np.interp(t, [0, .003, s, s + .06], [0, 1, .7, 0])
@lru_cache(None)
def I_pad(ms, s, d): t = T(s + .2); x = sum(osc(np.full(len(t), hz(m) * (1 + d * .004)) * (1 + .003 * np.sin(TAU * .7 * t + m)), 'saw') for m in ms) / 3; return lp(x, 1900) * np.interp(t, [0, .08, s, s + .2], [0, 1, 1, 0])
def bend(m, s, cents=22): t = T(s); return hz(m) * (1 - .03 * np.exp(-t / .016)) * 2 ** (cents / 1200 * np.sin(TAU * 5.8 * t) * np.clip((t - .16) * 5, 0, 1))
@lru_cache(None)
def I_synth(m, s): f = bend(m, s + .06); n = len(f); t = T(s + .06); x = osc(f, 'sq') * .5 + osc(f * 1.006, 'saw') * .5 + osc(f * .994, 'saw') * .5; return moving(x, hz(m) * 2.4 + 3000 * np.exp(-t / .12), 2.0, .03) * np.interp(t, [0, .004, .08, s, s + .06], [0, 1, .78, .7, 0])
@lru_cache(None)
def I_brass(m, s): x = [brass(m + 0, s, 1) for _ in range(1)][0]; return x + brass(m - 12, s, .8) * .35
@lru_cache(None)
def I_organ(m, s): t = T(s + .04); f = np.full(len(t), hz(m)) * (1 + .004 * np.sin(TAU * 6.8 * t)); return sat(sum(osc(f * k) * v for k, v in ((.5, .6), (1, 1), (1.5, .5), (2, .6), (3, .3), (4, .3))) * (1 + .18 * np.sin(TAU * 6.8 * t)) * .45 + mix(s + .04, (0, click(.004, 1800), .3))[:len(t)], 1.9) * np.interp(t, [0, .004, s, s + .04], [0, 1, .92, 0]) * .8
@lru_cache(None)
def I_gtrlead(m, s): t = T(s + .06); f = bend(m, s + .06, 32); x = osc(f, 'saw') + .5 * osc(f * 1.002, 'saw'); return lp(np.tanh(moving(x, 700 + hz(m) * 2 + 1500 * np.exp(-t / .1), 1.8, .05) * 5), 5200) * np.interp(t, [0, .003, s, s + .06], [0, 1, .85, 0]) * .75
@lru_cache(None)
def I_pluck(m, s): s = .45; return sat(pluck(m, s, .35) * 1.2 + mar(m, s) * .6, 1.4)
@lru_cache(None)
def I_bell(m, s): return bell(m, 1.0) * .9
FM = dict(a=A, o=O, u=U, e=E_, i=I)
@lru_cache(None)
def I_chant(m, s, v):                                # 声のメロディ。意味のない言葉で歌う
    n = len(T(s + .05)); L = s + .05; f = hz(m - 12); a, b = FM['oaeiu'[v % 5]], FM['aeaoi'[v % 5]]; o = np.zeros(n)
    for d, w in ((0, 1), (.007, .6), (-.008, .6)): p = [(0, f * (1 + d) * .93), (.035, f * (1 + d)), (L, f * (1 + d))]; o += voice(p, [(0, a), (.05, b), (L, b)], L, .02, .06) * w
    o += lp(osc(np.full(n, hz(m)), 'sq'), 3000) * .22
    return sat(o * .5 + mix(L, (0, bp(noise(.03), 1800, 6000) * dec(.03, .008), .5 if v % 3 else 0))[:n], 1.6) * np.interp(T(L), [0, .012, s, L], [0, 1, .85, 0])
@lru_cache(None)
def I_hey(k): return verb(sum(voice([(0, f * .9), (.04, f * 1.12), (.2, f * .82)], [(0, E_), (.1, E_), (.2, I)], .22, .12, .25) * dec(.22, .16, .012) for f in (212, 247, 291, 330)) * .4, .4, .3, 5000, stereo=False)

def even(x): return x / (np.sqrt((hp(x[:N(.25)], 300) ** 2).mean()) + .02)       # 音の高さで大きさが変わらないようにそろえる
def third(m, c):                                    # ハモリ：すぐ下の和音の音
    for k in range(m - 3, m - 10, -1):
        if (k - c[0]) % 12 in [x % 12 for x in c[1]]: return k
    return m - 12
def render(id):
    sd.R = np.random.default_rng(sum(map(ord, id))); rnd = np.random.default_rng(5); song = SONGS[id]; step = 15 / song['bpm']; sw = song.get('swing', 0); secs = song['form'].split(); plan = []
    for k in secs:
        p = section(song, k[0]); cs = [chord(x) for x in p['chords'].split()]; me = melody(p['lead']); plan += [(p, c, cs[(i + 1) % len(cs)], me[i], i, len(cs), '+' in k, k[0]) for i, c in enumerate(cs)]
    n = int(round(len(plan) * 16 * step * SR)); bus = {k: np.zeros((n, 2)) for k in ('drum', 'low', 'mid', 'lead', 'send')}; duck = np.ones(n)
    def put(b, at, x, v, p=0, wet=0):
        i = int(at * SR) % n; j = (np.arange(len(x)) + i) % n; l, r = v * np.cos((p + 1) * np.pi / 4) * 1.41, v * np.sin((p + 1) * np.pi / 4) * 1.41
        np.add.at(bus[b], (j, 0), x * l) if len(x) > n else bus[b].__setitem__((j, 0), bus[b][j, 0] + x * l); bus[b][j, 1] += x * r
        if wet: bus['send'][j, 0] += x * l * wet; bus['send'][j, 1] += x * r * wet
    low = lambda r: 36 + r - (12 if r > 7 else 0); vi = 0; steady = id in ('mama', 'calm', 'school', 'park', 'box')
    for bar, (p, c, nx, notes, b, nb, plus, sec) in enumerate(plan):
        at = lambda i: (bar * 16 + i + (sw if i % 2 else 0)) * step + rnd.normal(0, .0016) + .002; g = lambda k: (p.get(k) or '').ljust(16, '.'); last = b == nb - 1 and not steady; run = lambda s, i: next((k for k in range(1, 17 - i) if i + k >= 16 or s[i + k] != '-'), 1)
        up = [(m if m >= 63 else m + 12) for m in (60 + (c[0] + x) % 12 for x in c[1])]; ms = tuple(sorted(up))
        if b == 0 and not steady: put('drum', at(0), I_crash(), .34, -.3, .1)
        if b == nb // 2 and sec == 'B': put('drum', at(0), I_crash(), .22, .4, .1)
        for i in range(16):
            v = 1 + rnd.normal(0, .05); fill = last and i >= 8 and g('snare').strip('.')
            if g('kick')[i] == 'x' and not (fill and i > 10):
                put('drum', at(i), I_kick(), .95 * v); a = int(at(i) * SR) % n; m = min(N(.16), n - a); duck[a:a + m] = np.minimum(duck[a:a + m], 1 - .34 * np.exp(-np.arange(m) / SR / .06))
            if fill:
                if 'x.xxx.xx'[i - 8] == 'x': (put('drum', at(i), I_tom(50 - (i - 8) * 1.4), .62, -.5 + (i - 8) * .14, .12) if b % 2 and plus else put('drum', at(i), I_snare(i % 3), .34 + (i - 8) * .035, 0, .1))
            elif g('snare')[i] == 'x':
                soft = i % 4 != 0; put('drum', at(i), I_snare(i % 3), (.24 if soft else .62) * v, .05, .12)
                if p.get('clap') and not soft: put('drum', at(i), I_clap(), .4, .15, .15)
            if g('rim')[i] == 'x': put('drum', at(i), I_rim(), .3, -.35, .1)
            h = g('hat')[i]
            if h in 'xo': put('drum', at(i), I_hat(i % 4, h == 'o'), (.34 if i % 4 == 0 else .2 if i % 2 else .27) * v * (.8 if h == 'o' else 1), .28)
            if plus and not steady and i % 4 == 2: put('drum', at(i), I_hat(i % 4 + 7, False), .22, -.45)
            if g('hey')[i] == 'x' and b % 2: put('drum', at(i), I_hey(0), .5, -.15, .25)
            q = g('bass')[i]
            if q not in '.-':
                r = low(c[0]); m = low(nx[0]) - 1 if q == '1' else r + {'0': 0, '3': c[1][1], '5': 6 if c[1][2] == 6 else 7, '6': 6, '7': 10, '8': 12}[q]; m += 12 if m < 31 else 0; put('low', at(i), I_bass(m, round(run(g('bass'), i) * step * .9, 3), bool(p.get('slap'))), .5 * v)
            s = g('stab')[i]
            if s in 'xX': put('mid', at(i), I_stab(ms, round(run(g('stab'), i) * step * (.9 if s == 'X' else .5), 3)), .15 if p.get('gtr') else .2, -.3, .2)
            q = g('gtr')[i]
            if q == 'c': [put('mid', at(i), I_chk(i % 3 + 3 * k), .2 * v, (-.6, .6)[k]) for k in (0, 1)]
            elif q in 'xX':
                L = round(run(g('gtr'), i) * step * .93, 3); clean = song['bpm'] < 126 or g('gtr').startswith('..x')
                if clean: put('mid', at(i), I_strum(ms, min(L, .11) if q == 'x' else L, i % 4 == 2), .42 * v, .5, .12)
                else: r = 40 + (c[0] - 4) % 12; [put('mid', at(i), I_power(r, L, k, q == 'x'), (.2 if q == 'x' else .17) * v, (-.8, .8)[k], .04) for k in (0, 1)]
            if (p.get('arp') or plus and sec == 'B' and not steady) and i % 2 == 0: put('mid', at(i), I_pluck((ms + (ms[0] + 12,))[(0, 2, 1, 3, 2, 1, 3, 2)[i // 2] % (len(ms) + 1)] + 12, .2), .1, (-.7, .7)[i // 2 % 2], .35)
        if p.get('pad') or p.get('drone') or plus and sec == 'A': [put('mid', at(0), I_pad(ms, round(16 * step, 3), d), .085, d * .8, .2) for d in (-1, 1)]
        if p.get('drone'): put('low', at(0), I_bass(low(c[0]), round(16 * step, 3), False), .2)
        if p.get('brass') or plus and sec == 'B' and p['voice'] != 'brass' and not steady:
            for i in ((0, 6) if b % 2 == 0 else (0, 6, 12)): [put('mid', at(i), I_brass(m, round(step * (2.6 if i else 1.6), 3)), .1, (-.5, .1, .5, .3)[k % 4], .25) for k, m in enumerate(ms)]
        for i, (a, l, m) in enumerate(notes):
            vo = p['voice']; L = round(l * step * .94, 3); ex = (vi,) if vo == 'chant' else (); f = lambda m, L, *ex, f=globals()['I_' + vo]: even(f(m, L, *ex)); w = dict(synth=.075, brass=.08, organ=.08, gtrlead=.08, pluck=.085, bell=.08, chant=.085)[vo]; vi = (vi * 3 + m + i) % 15
            put('lead', at(a), f(m, L, *ex), w, 0, .3)
            if p.get('harm') or plus: put('lead', at(a), f(third(m, c), L, *ex), w * .5, .35, .25)
            if plus and vo in ('chant', 'pluck', 'organ', 'synth') and not steady: put('lead', at(a), I_synth(m, L) if vo != 'synth' else I_brass(m, L), .09, -.35, .3)
    ring = lambda x, ir: np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(ir, n), n)        # くり返しの継ぎ目でも、響きが切れない
    bus['mid'] *= 1.3; bus['drum'] *= 1.12
    if os.environ.get('STEMS'): b_ = lambda x: 20 * np.log10(np.sqrt((bp(x.mean(1), 350, 4500) ** 2).mean()) + 1e-9); print(id, {k: round(b_(bus[k]), 1) for k in ('drum', 'low', 'mid', 'lead')}, flush=True)
    out = bus['drum'] + (bus['low'] + bus['mid']) * duck[:, None] + bus['lead'] * (.55 + .45 * duck[:, None])
    for ch in (0, 1):
        s = bus['send'][:, ch]; e = np.zeros(n); d = int(3 * step * SR)
        for k in range(1, 5): e += np.roll(bus['send'][:, (ch + k) % 2], d * k) * .42 ** k
        ir = noise(1.4) * np.exp(-T(1.4) * 5.2); ir = hp(lp(ir, 6000, 1), 300, 1); ir /= np.sqrt((ir ** 2).sum()); out[:, ch] += ring(s, ir) * .55 + lp(e, 3200, 1) * .6
    out = np.fft.irfft(np.fft.rfft(out, axis=0) * (np.fft.rfftfreq(n, 1 / SR)[:, None] > 38), n, axis=0)
    out = np.stack([sd.phone(out[:, k]) * .5 + out[:, k] * .5 for k in (0, 1)], 1); air = np.stack([hp(out[:, k], 5000, 1) for k in (0, 1)], 1); out = out + air * .25
    out /= np.sqrt((out ** 2).mean()); e = np.sqrt(ring((out ** 2).mean(1), np.exp(-T(.12) / .03) / (.03 * SR)).clip(1e-6)); out *= (np.minimum(1, (1.05 / e)) ** .45)[:, None]
    out = np.tanh(out / np.sqrt((out ** 2).mean()) * .235 * 1.15) / 1.15 * 1.05 * song['gain']; return id, out
def save(a):
    id, x = a; n = len(x); head = np.zeros((N(.5), 2)); head[N(.1)] = .95; enc(np.concatenate([head, x[-N(.1):], x, x[:N(.2)]]), f'{HERE}/music/{id}.mp3', '112k'); return id, round(n / SR, 5), round(float(np.sqrt((x ** 2).mean())), 3), round(float(np.abs(x).max()), 2)
def job(id): return save(render(id))
if __name__ == '__main__':
    os.makedirs(HERE + '/music', exist_ok=True); ids = sys.argv[1:] or list(SONGS); done = Pool(min(4, os.cpu_count())).map(job, ids, 1); print(done)
    f = HERE + '/songs.js'; old = json.loads(re.search(r'SONGS = (.*);', open(f).read()).group(1)) if os.path.exists(f) else {}
    old.update({i: [n, SONGS[i]['name']] for i, n, *_ in done}); open(f, 'w').write('// tools/music.py が書き出したもの。曲の長さ（秒）と名前。名前のある曲は、対戦でランダムに流れる\nexport const SONGS = ' + json.dumps({k: old[k] for k in SONGS if k in old}, ensure_ascii=False) + ';\n')
