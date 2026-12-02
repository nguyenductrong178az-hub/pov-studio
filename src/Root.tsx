import { Fragment } from "react";
import { Composition, Still } from "remotion";
import { PovTest } from "./PovTest";
import { FaceCloseup, Turnaround } from "./character/Sheets";
import { STYLES } from "./character/styles";
import { ANIME_STYLES } from "./anime/styles";
import { RenView, VIEWS } from "./anime/Views";
import { JUNO_STYLES } from "./juno/styles";
import { JunoView, JVIEWS } from "./juno/Views";
import { CAST } from "./cast/cast";
import { CastLineup, CastView, CVIEWS } from "./cast/Views";
import { KlassenzimmerRaw } from "./scenes/klassenzimmer/Scene";
import { NachtzugRaw, DURATION_S as NZ_DUR } from "./scenes/nachtzug/Scene";
import { NextdoorRaw, DURATION_S as ND_DUR } from "./scenes/nextdoor/Scene";
import { StilFigur, StilGesicht, StilPalette, STIL_IDS } from "./stile/Views";
import { DURATION_S } from "./scenes/klassenzimmer/timeline";
import { Mile14OfficeRaw, OFFICE_DURATION_S } from "./scenes/mile14/Office";
import { Mile14DriveRaw, DRIVE_DURATION_S, DRIVE2_DURATION_S } from "./scenes/mile14/Drive";
import { Mile14LotRaw, LOT_DURATION_S, C08C_DURATION_S, ARRIVE_DURATION_S, C15L_DURATION_S, C17_T, C20_T, C21_END, C22_T, NB, C26_T, PH, C29_T, MU, C36_T, TA, C41_T, RA } from "./scenes/mile14/Lot";
import { NeuStill, NEU_IDS, NEU_VIEWS } from "./stile2/Neu";
import { ColumnP1Gouache, ColumnP1Paint3D } from "./scenes/column/Gouache";
import { ColumnP1Toon } from "./scenes/column/Toon";
import { ColumnP7Toon, COLP7_DURATION_S } from "./scenes/column/Part7";
import { ColumnP8Card, ColumnP8Toon, COLP8_DURATION_S } from "./scenes/column/Part8";
import { ColumnP6Toon, COLP6_DURATION_S } from "./scenes/column/Part6";
import { ColumnP5Toon, COLP5_DURATION_S } from "./scenes/column/Part5";
import { ColumnP4Toon, COLP4_DURATION_S } from "./scenes/column/Part4";
import { ColumnP3Toon, COLP3_DURATION_S } from "./scenes/column/Part3";
import { ColumnP2Toon, COLP2_DURATION_S } from "./scenes/column/Part2";
import { PovWalkTest, POV_DUR } from "./scenes/column/PovWalk";
import { ColumnP1Raw, COL_DURATION_S } from "./scenes/column/Cell";
import { ScarecrowStopRaw, STOP_DURATION_S, P2_DURATION_S, P3_DURATION_S, P4_DURATION_S, P5_DURATION_S, P6_DURATION_S, P7_DURATION_S, P8_DURATION_S } from "./scenes/scarecrow/Stop";
import { CarTest } from "./scenes/mile14/CarTest";
import { Mile14Raw, WALK_DURATION_S as M14_WALK, DURATION_S as M14_DUR, TALK_DURATION_S as M14_TALK, CABIN_DURATION_S as M14_CABIN } from "./scenes/mile14/Scene";

export const WIDTH = 1920;
export const HEIGHT = 1080;
export const FPS = 30;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="PovTest" component={PovTest} durationInFrames={3 * FPS} fps={FPS} width={WIDTH} height={HEIGHT} />
    {STYLES.map((s) => (
      <Still key={s.id} id={`Turnaround-${s.id}`} component={Turnaround} defaultProps={{ styleId: s.id }} width={WIDTH} height={HEIGHT} />
    ))}
    {STYLES.map((s) => (
      <Still key={s.id} id={`Face-${s.id}`} component={FaceCloseup} defaultProps={{ styleId: s.id }} width={WIDTH} height={HEIGHT} />
    ))}
    {ANIME_STYLES.flatMap((s) =>
      VIEWS.map((v) => (
        <Still key={`${s.id}-${v.id}`} id={`Ren-${s.id}-${v.id}`} component={RenView} defaultProps={{ styleId: s.id, view: v.id }} width={WIDTH} height={HEIGHT} />
      )),
    )}
    {JUNO_STYLES.flatMap((s) =>
      JVIEWS.map((v) => (
        <Still key={`j-${s.id}-${v.id}`} id={`Juno-${s.id}-${v.id}`} component={JunoView} defaultProps={{ styleId: s.id, view: v.id }} width={WIDTH} height={HEIGHT} />
      )),
    )}
    {CAST.flatMap((f) =>
      CVIEWS.map((v) => (
        <Still key={`c-${f.id}-${v.id}`} id={`Cast-${f.id}-${v.id}`} component={CastView} defaultProps={{ figId: f.id, view: v.id }} width={WIDTH} height={HEIGHT} />
      )),
    )}
    <Still id="Cast-Lineup" component={CastLineup} width={WIDTH} height={HEIGHT} />
    {STIL_IDS.map((id) => (
      <Fragment key={`stil-${id}`}>
        <Still id={`Stil-${id}-figur`} component={StilFigur} defaultProps={{ id }} width={WIDTH} height={HEIGHT} />
        <Still id={`Stil-${id}-gesicht`} component={StilGesicht} defaultProps={{ id }} width={WIDTH} height={HEIGHT} />
        <Still id={`Stil-${id}-palette`} component={StilPalette} defaultProps={{ id }} width={WIDTH} height={HEIGHT} />
        <Still id={`Stil-${id}-pov`} component={KlassenzimmerRaw} defaultProps={{ stil: id, at: 0.8 }} width={WIDTH} height={HEIGHT} />
      </Fragment>
    ))}
    <Composition id="Nachtzug-Raw" component={NachtzugRaw} durationInFrames={Math.ceil(NZ_DUR * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Still id="Nachtzug-Probe" component={NachtzugRaw} defaultProps={{ at: 2.0 }} width={WIDTH} height={HEIGHT} />
    <Composition id="Nextdoor-Raw" component={NextdoorRaw} durationInFrames={Math.ceil(ND_DUR * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Still id="Nextdoor-Probe" component={NextdoorRaw} defaultProps={{ at: 2.0 }} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-Test-Raw" component={Mile14Raw} durationInFrames={Math.ceil(M14_DUR * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C17-Raw" component={Mile14Raw} defaultProps={{ c17: true }} durationInFrames={Math.ceil(3.5 * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C17-Talk-Raw" component={Mile14Raw} defaultProps={{ c17: true, talk: true }} durationInFrames={Math.ceil(M14_TALK * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C15-Old-Raw" component={Mile14Raw} defaultProps={{ walk: true }} durationInFrames={Math.ceil(M14_WALK * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C20-Raw" component={Mile14Raw} defaultProps={{ cabin: true }} durationInFrames={Math.ceil(M14_CABIN * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C01-Raw" component={Mile14OfficeRaw} durationInFrames={Math.ceil(OFFICE_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C08b-Raw" component={Mile14LotRaw} durationInFrames={Math.ceil(LOT_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C08c-Raw" component={Mile14LotRaw} defaultProps={{ c08c: true }} durationInFrames={Math.ceil(C08C_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C14b-Raw" component={Mile14LotRaw} defaultProps={{ arr: 0 }} durationInFrames={Math.round(ARRIVE_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    {NEU_IDS.flatMap((id) => NEU_VIEWS.map((v) => <Still key={`${id}${v}`} id={`Neu-${id}-${v}`} component={NeuStill} defaultProps={{ id, view: v }} width={WIDTH} height={HEIGHT} />))}
    <Composition id="Column-P1-Paint3D" component={ColumnP1Paint3D} durationInFrames={Math.round(COL_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P1-Paint3D-Probe" component={ColumnP1Paint3D} defaultProps={{ probe: [0.6, 3.2, 5.2, 7.0, 12.0, 14.5, 18.5, 21.5] }} durationInFrames={32} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P1-Gouache" component={ColumnP1Gouache} durationInFrames={Math.round(COL_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P1-Gouache-Probe" component={ColumnP1Gouache} defaultProps={{ probe: [0.6, 3.2, 5.2, 7.0, 12.0, 14.5, 18.5, 21.5] }} durationInFrames={32} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P1-Toon" component={ColumnP1Toon} durationInFrames={Math.round(COL_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P1-Toon-Probe" component={ColumnP1Toon} defaultProps={{ probe: [0.6, 3.2, 5.2, 7.0, 12.0, 14.5, 18.5, 21.5] }} durationInFrames={32} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P2-Toon" component={ColumnP2Toon} durationInFrames={Math.round(COLP2_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P7-Toon" component={ColumnP7Toon} durationInFrames={Math.round(COLP7_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P7-Toon-Probe" component={ColumnP7Toon} defaultProps={{ probe: [2.5, 3.5, 4.6, 12.0, 13.5, 15.0, 17.5, 21.0] }} durationInFrames={32} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P8-Toon" component={ColumnP8Toon} durationInFrames={Math.round(COLP8_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P8-Card" component={ColumnP8Card} durationInFrames={1} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P8-Toon-Probe" component={ColumnP8Toon} defaultProps={{ probe: [20.0, 20.2, 20.4, 20.8, 21.2, 21.6, 21.7, 9.6] }} durationInFrames={32} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P6-Toon" component={ColumnP6Toon} durationInFrames={Math.round(COLP6_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P6-Toon-Probe" component={ColumnP6Toon} defaultProps={{ probe: [1.2, 1.5, 1.8, 2.2, 3.0, 4.4, 5.2, 5.7] }} durationInFrames={32} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P5-Toon" component={ColumnP5Toon} durationInFrames={Math.round(COLP5_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P5-Toon-Probe" component={ColumnP5Toon} defaultProps={{ probe: [1.2, 3.0, 9.0, 10.0, 11.0, 11.8, 12.6, 18.8] }} durationInFrames={32} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P4-Toon" component={ColumnP4Toon} durationInFrames={Math.round(COLP4_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P4-Toon-Probe" component={ColumnP4Toon} defaultProps={{ probe: [11.0, 11.6, 12.6, 14.0, 15.4, 16.0, 20.4, 21.5] }} durationInFrames={32} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P3-Toon" component={ColumnP3Toon} durationInFrames={Math.round(COLP3_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P3-Toon-Probe" component={ColumnP3Toon} defaultProps={{ probe: [3.3, 9.8, 13.9, 15.5, 17.0, 20.9, 21.7, 22.6] }} durationInFrames={32} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P2-Toon-Probe" component={ColumnP2Toon} defaultProps={{ probe: [5.4, 5.8, 6.0, 6.2, 6.5, 6.9, 7.4, 7.8] }} durationInFrames={32} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="POV-Walk-Test" component={PovWalkTest} durationInFrames={Math.round(POV_DUR * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="POV-Walk-Probe" component={PovWalkTest} defaultProps={{ probe: [0.5, 2.3, 3.4, 4.2, 5.3, 6.6, 7.6, 9.3] }} durationInFrames={32} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P1-Raw" component={ColumnP1Raw} durationInFrames={Math.round(COL_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Column-P1-Probe" component={ColumnP1Raw} defaultProps={{ probe: [0.6, 3.2, 5.2, 7.0, 12.0, 14.5, 18.5, 21.5] }} durationInFrames={32} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P1-Raw" component={ScarecrowStopRaw} durationInFrames={Math.round(STOP_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P1-Zoom" component={ScarecrowStopRaw} defaultProps={{ probe: [16.0], zoom: 6 }} durationInFrames={4} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P1-Probe" component={ScarecrowStopRaw} defaultProps={{ probe: [1.5, 4.0, 7.0, 10.3, 11.8, 16.0, 17.6, 20.4] }} durationInFrames={32} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P2-Raw" component={ScarecrowStopRaw} defaultProps={{ part: 2 }} durationInFrames={Math.round(P2_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P2-Probe" component={ScarecrowStopRaw} defaultProps={{ part: 2, probe: [0.0, 5.0, 11.5, 19.9, 22.3, 24.1, 25.6, 27.0, 30.0] }} durationInFrames={36} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P3-Raw" component={ScarecrowStopRaw} defaultProps={{ part: 3 }} durationInFrames={Math.round(P3_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P3-Probe" component={ScarecrowStopRaw} defaultProps={{ part: 3, probe: [0.0, 1.2, 2.6, 4.6, 6.9, 7.7, 8.6, 9.6, 12.6, 13.4, 16.0, 20.45] }} durationInFrames={48} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P4-Raw" component={ScarecrowStopRaw} defaultProps={{ part: 4 }} durationInFrames={Math.round(P4_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P4-Probe" component={ScarecrowStopRaw} defaultProps={{ part: 4, probe: [0.0, 1.8, 2.6, 6.0, 9.6, 10.8, 13.5, 15.6, 17.0, 19.0, 21.8, 23.2, 25.5, 30.0] }} durationInFrames={56} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P5-Raw" component={ScarecrowStopRaw} defaultProps={{ part: 5 }} durationInFrames={Math.round(P5_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P5-Probe" component={ScarecrowStopRaw} defaultProps={{ part: 5, probe: [0.0, 1.8, 3.0, 5.5, 9.0, 12.6, 14.8, 17.0, 19.7, 22.6, 25.5, 30.3] }} durationInFrames={48} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P6-Raw" component={ScarecrowStopRaw} defaultProps={{ part: 6 }} durationInFrames={Math.round(P6_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P6-Probe" component={ScarecrowStopRaw} defaultProps={{ part: 6, probe: [19.9, 23.1, 24.0, 24.6, 26.5, 31.7] }} durationInFrames={24} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P7-Raw" component={ScarecrowStopRaw} defaultProps={{ part: 7 }} durationInFrames={Math.round(P7_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P7-Probe" component={ScarecrowStopRaw} defaultProps={{ part: 7, probe: [0, 6.5, 11.3, 15.9, 19.8, 24.0] }} durationInFrames={24} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P8-Raw" component={ScarecrowStopRaw} defaultProps={{ part: 8 }} durationInFrames={Math.round(P8_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Scarecrow-P8-Probe" component={ScarecrowStopRaw} defaultProps={{ part: 8, probe: [0, 5.2, 12.6, 16.0, 24.5, 29.8] }} durationInFrames={24} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C14b-Probe" component={Mile14LotRaw} defaultProps={{ arr: 0, probe: [0, 3] }} durationInFrames={120} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C15-Raw" component={Mile14LotRaw} defaultProps={{ arr: ARRIVE_DURATION_S }} durationInFrames={Math.round(C15L_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    {/* C17–C19 và C20–C21 trong cùng thế giới arrive với C15 (nối liền, có xe tôi đỗ phía sau) */}
    <Composition id="Mile14-C17L-Raw" component={Mile14LotRaw} defaultProps={{ arr: C17_T }} durationInFrames={Math.round((C20_T - C17_T) * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C20L-Raw" component={Mile14LotRaw} defaultProps={{ arr: C20_T }} durationInFrames={Math.round((C21_END - C20_T) * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C41-Raw" component={Mile14LotRaw} defaultProps={{ arr: C41_T }} durationInFrames={Math.round(RA.dur * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C36-Raw" component={Mile14LotRaw} defaultProps={{ arr: C36_T }} durationInFrames={Math.round(TA.dur * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C29-Raw" component={Mile14LotRaw} defaultProps={{ arr: C29_T }} durationInFrames={Math.round(MU.dur * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C26-Raw" component={Mile14LotRaw} defaultProps={{ arr: C26_T }} durationInFrames={Math.round(PH.dur * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C22-Raw" component={Mile14LotRaw} defaultProps={{ arr: C22_T }} durationInFrames={Math.round(NB.dur * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-CarTest" component={CarTest} durationInFrames={24} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C08b-Probe" component={Mile14LotRaw} defaultProps={{ probe: [12.1, 12.3, 12.5] }} durationInFrames={24} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C09-Raw" component={Mile14DriveRaw} durationInFrames={Math.ceil(DRIVE_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C13-Raw" component={Mile14DriveRaw} defaultProps={{ part2: true }} durationInFrames={Math.ceil(DRIVE2_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C13-Probe" component={Mile14DriveRaw} defaultProps={{ part2: true, debug: true }} durationInFrames={Math.ceil(DRIVE2_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="Mile14-C09-Probe" component={Mile14DriveRaw} defaultProps={{ debug: true }} durationInFrames={Math.ceil(DRIVE_DURATION_S * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Still id="Mile14-C01" component={Mile14OfficeRaw} defaultProps={{ at: 0.3 }} width={WIDTH} height={HEIGHT} />
    <Still id="Mile14-C17" component={Mile14Raw} defaultProps={{ at: 2.2, c17: true }} width={WIDTH} height={HEIGHT} />
    <Still id="Mile14-Probe" component={Mile14Raw} defaultProps={{ at: 1.0 }} width={WIDTH} height={HEIGHT} />
    <Composition id="Klassenzimmer-Raw" component={KlassenzimmerRaw} durationInFrames={DURATION_S * FPS} fps={FPS} width={WIDTH} height={HEIGHT} />
  </>
);
