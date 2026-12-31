# 先行研究メモ

2026-12-31のWeb検索による。網羅的な調査ではない。「確認」は、どこまで読んだかを示す。

## 近い先行例
| 研究・ツール | この作品との関係 | 確認 |
|---|---|---|
| Burleigh (2013) [博士論文、カルガリー大学](https://prism.ucalgary.ca/handle/11023/1225) | 6倍音を螺旋に表示。1音足したときの不協和の変化を計算し、「花びら」と発想が近い | 要旨と検索結果の抜粋 |
| [Visual Harmonics](https://github.com/elias1328/Visual-Harmonics) | 螺旋上で和音を弾き、倍音のそろいを見る。Plomp–Levelt / Sethares系 | 検索結果の抜粋 |
| [Harmonics Lab](https://github.com/abpaudel/harmonics-lab) | 一致する倍音を緑、ぶつかる倍音を赤で表示 | 検索結果の抜粋 |
| Hélie & Picasso (2017) [The Snail](https://dafx.de/paper-archive/details/yc8lNyEfpn6l1_o-O-seNA) | 実音のスペクトルを螺旋にリアルタイム表示 | 要旨 |
| Gaulhiacほか (2023) [Harmonic Maps](https://www.tenor-conference.org/proceedings/2023/13-TENOR_BOSTON_2023_paper_9279Gaulhiac.pdf) | 三和音の倍音の一致とざらつきを地図にする | 本文（要約経由） |

立体の螺旋、床の円、花びら、進行を1つにした例は、この検索では見つからなかった。「世界初」とは書かないこと。

## 理論
| 研究 | 要点 | 確認 |
|---|---|---|
| Drobisch（19世紀半ば）、[Shepard (1982)](https://en.wikipedia.org/wiki/Pitch_space) | 音高の螺旋モデル | 二次資料と要旨 |
| [Tymoczko (2006)](https://doi.org/10.1126/science.1126287) | 和音の距離を、構成音の動く量で測る | 紹介記事 |
| [Herremans & Chew (2016)](https://core.ac.uk/download/77040497.pdf) | 螺旋モデルから調性の緊張を3通りに数値化 | 要旨 |
| [Plomp & Levelt (1965)](https://www.mpi.nl/publications/item66382/tonal-consonance-and-critical-bandwidth) | 純音2つは臨界帯域の約1/4離れたとき最も不協和 | 要旨 |
| [McDermottほか (2010)](https://pmc.ncbi.nlm.nih.gov/articles/PMC2885564) | うなりより調波性が協和の好みをよく予測 | 本文（要約経由） |
| [McDermottほか (2016)](https://pubmed.ncbi.nlm.nih.gov/27409816/) | チマネの人々は協和音と不協和音を同程度に心地よいと評価 | 要旨 |
| [Harrison & Pearce (2020)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7032667) | 協和は干渉、周期性・調波性、文化的な慣れの組み合わせ | 本文の一部（要約経由） |
| [Marjiehほか (2024)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11258268) | 音色で協和の山が動く。整数比からのわずかなずれが好まれる | 本文の一部（要約経由） |

## 緊張度（次の作業Aに直結）
- [藤澤・Cook・長田・片寄 (2006)](https://ist.ksc.kwansei.ac.jp/~nagata/fujisawa/paper/Fujisawa0608.pdf): 不協和度、緊張度、モダリティの3指標。緊張度は2つの音程が等しいほど大きい。増三和音は緊張度が最大だが、不協和度は最大ではない。
- [Cook & Fujisawa (2006)](https://kb.osu.edu/items/42b22462-fc16-5356-bf59-6b03a685fc8d): 上のモデルの英語論文。
- [和音性の計算法と曲線の描き方](https://kansai-u.repo.nii.ac.jp/records/10910): 計算式とC言語・MATLABのプログラムの解説。実装時はまずこれを読む。

見解の割れている点: ざらつきの重みは、McDermottほか (2010) では弱く、Harrison & Pearce (2020) の再分析では干渉モデルが最上位の一つ。断定しない。
