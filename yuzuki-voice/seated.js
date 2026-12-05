"use strict";
// Opt-in seated prototype; legacy atlas stays separate.
const YV_SEATED_IDS=["ear_R_visible","ear_L_visible","hair_ahoge","tail_visible","pendant_R","pendant_L","lower_leg_R","lower_leg_L","body_remainder","eye_R_patch","eye_L_patch","mouth_patch"];
// v2 adds visible-only material partitions; do not animate until hidden art exists.
const YV_SEATED_NEW_IDS=["hair_back_L_visible","hair_back_R_visible","hair_front_L_visible","hair_front_R_visible","sleeve_ribbon_L_visible","sleeve_ribbon_R_visible","obi_bow_visible","obi_bell_visible","hair_ornament_L_visible","hair_ornament_R_visible"];
const YV_SEATED_V2_IDS=[...YV_SEATED_IDS.slice(0,9),...YV_SEATED_NEW_IDS,...YV_SEATED_IDS.slice(9)];
// v3: additional visible-only body and cloth partitions, held static.
const YV_SEATED_BODY_IDS=["hand_R_visible","hand_L_visible","upper_arm_R_visible","upper_arm_L_visible","chest_kimono_visible","sleeve_R_visible","sleeve_L_visible","kimono_hem_visible","drape_R_visible","drape_L_visible"];
const YV_SEATED_V3_IDS=[...YV_SEATED_V2_IDS.slice(0,-3),...YV_SEATED_BODY_IDS,...YV_SEATED_V2_IDS.slice(-3)];
// v4: visible-only head and upper-leg partitions. No hidden artwork yet.
const YV_SEATED_HEAD_IDS=["hair_pin_visible","face_skin_visible","neck_visible","bangs_center_visible","bangs_R_visible","bangs_L_visible","upper_leg_R_visible","upper_leg_L_visible"];
const YV_SEATED_V4_IDS=[...YV_SEATED_V3_IDS.slice(0,-3),...YV_SEATED_HEAD_IDS,...YV_SEATED_V3_IDS.slice(-3)];
// v5: original-master visible face partitions, not hidden anatomy.
const YV_SEATED_FACE_RULES={"eye_R_patch":[["eye_R_iris_visible",[[463,300],[466,296],[472,293],[482,291],[490,292],[497,296],[502,302],[504,309],[505,318],[502,324],[495,327],[486,332],[478,332],[472,328],[468,323],[464,315],[462,307]]],["eye_R_lash_visible",[[439,321],[444,313],[446,303],[451,296],[451,289],[458,292],[464,286],[474,283],[484,283],[493,284],[502,289],[508,298],[500,294],[490,291],[480,291],[471,294],[464,300],[461,307],[459,316],[460,325],[454,323],[447,320]]],["eye_R_white_visible",[[462,302],[461,309],[464,318],[471,328],[478,332],[468,333],[460,330],[455,325],[454,318],[456,310]]]],"eye_L_patch":[["eye_L_iris_visible",[[569,280],[573,273],[580,269],[588,268],[596,270],[602,274],[608,282],[609,290],[607,299],[602,305],[597,307],[580,307],[575,304],[571,298],[569,290]]],["eye_L_lash_visible",[[558,282],[561,273],[568,266],[576,261],[586,257],[598,258],[607,255],[605,260],[615,263],[622,268],[630,276],[635,278],[627,286],[619,298],[617,289],[611,278],[603,272],[595,269],[586,268],[577,271],[570,277],[566,284]]],["eye_L_white_visible",[[609,279],[616,282],[619,288],[618,296],[612,303],[605,307],[600,307],[605,302],[608,295],[610,287]]]],"mouth_patch":[["mouth_teeth_visible",[[534,347],[539,344],[547,341],[555,340],[562,341],[559,343],[551,344],[543,345],[537,347]]],["mouth_inner_visible",[[531,350],[535,347],[543,345],[551,344],[559,342],[565,341],[567,345],[568,351],[565,357],[560,362],[552,364],[544,363],[537,359],[533,355]]]]};
const YV_SEATED_V5_IDS=YV_SEATED_V4_IDS.flatMap(id=>[id,...(YV_SEATED_FACE_RULES[id]||[]).map(r=>r[0])]);
// v6 supplemental eye textures are not part of the neutral visible partition.
const YV_SEATED_GAZE_IDS=["eye_R_sclera_fill","eye_R_iris_full","eye_L_sclera_fill","eye_L_iris_full"];
const YV_SEATED_V6_IDS=[...YV_SEATED_V5_IDS,...YV_SEATED_GAZE_IDS];
// v7 adds estimated lid overlays. They are not drawn in the neutral pose.
const YV_SEATED_LID_IDS=["eye_R_lid_1","eye_R_lid_2","eye_R_lid_3","eye_L_lid_1","eye_L_lid_2","eye_L_lid_3"];
const YV_SEATED_V7_IDS=[...YV_SEATED_V6_IDS,...YV_SEATED_LID_IDS];
const YV_SEATED_BLINK_MS=260;
// v8: optional mouth overlays and future rig reference art.
const YV_SEATED_MOUTH_IDS=["mouth_closed_overlay","mouth_small_overlay","mouth_round_overlay"];
const YV_SEATED_REFERENCE_IDS=["forehead_fill_estimate","brow_R_estimate","brow_L_estimate"];
const YV_SEATED_V8_IDS=[...YV_SEATED_V7_IDS,...YV_SEATED_MOUTH_IDS,...YV_SEATED_REFERENCE_IDS];
// Schema 9: local eye rig, continuous clipping and affine mesh strips.
const YV_SEATED_EYE_RIG_IDS=["R","L"].flatMap(side=>["skin_clean","aperture_original","lash_mesh","hair_foreground"].map(name=>"eye_"+side+"_"+name));
const YV_SEATED_V9_IDS=[...YV_SEATED_V8_IDS,...YV_SEATED_EYE_RIG_IDS];
const YV_SEATED_EYE_KEYS={R:{xs:[441,450,459,469,480,490,499,507],top:[320,306,296,290,287,289,292,298],close:[319,320,323,325,324,321,317,312]},L:{xs:[557,565,575,586,598,610,622,635],top:[284,275,267,263,262,264,270,278],close:[285,289,293,295,295,291,286,278]}};
// Schema 10: original visible foreground strands with exclusive pixel ownership.
const YV_SEATED_FRINGE_IDS=["fringe_R_eye_visible","fringe_center_tip_visible","fringe_L_eye_visible"];
const YV_SEATED_V10_IDS=[...YV_SEATED_V9_IDS,...YV_SEATED_FRINGE_IDS];
// Schema 11: conservative visible cheek locks and inner fringe cutouts.
const YV_SEATED_REFINED_IDS=["cheek_lock_R_visible","cheek_lock_L_visible","bangs_inner_R_visible"];
const YV_SEATED_V11_IDS=[...YV_SEATED_V10_IDS,...YV_SEATED_REFINED_IDS];
// Schema 12: exposed forehead cutouts and reference-only original brow samples.
const YV_SEATED_FOREHEAD_IDS=["forehead_R_visible","forehead_L_visible"];
const YV_SEATED_BROW_SAMPLE_IDS=["brow_R_original_sample","brow_L_original_sample"];
const YV_SEATED_V12_IDS=[...YV_SEATED_V11_IDS,...YV_SEATED_FOREHEAD_IDS,...YV_SEATED_BROW_SAMPLE_IDS];
// Schema 13: original jaw hair cutouts, separate face-base and brow inspection assets.
const YV_SEATED_JAW_HAIR_IDS=["jaw_hair_R_visible","jaw_hair_L_visible"];
const YV_SEATED_FACE_BASE_IDS=["face_base_clean_estimate","face_base_original_pixels"];
const YV_SEATED_BROW_PIGMENT_IDS=["brow_R_pigment_sample","brow_L_pigment_sample"];
const YV_SEATED_V13_IDS=[...YV_SEATED_V12_IDS,...YV_SEATED_JAW_HAIR_IDS,...YV_SEATED_FACE_BASE_IDS,...YV_SEATED_BROW_PIGMENT_IDS];
// Schema 14: localized reference-only underlay for an original fringe tip.
const YV_SEATED_FRINGE_UNDERLAY="fringe_center_motion_underlay";
const YV_SEATED_V14_IDS=[...YV_SEATED_V13_IDS,YV_SEATED_FRINGE_UNDERLAY];
const YV_SEATED_SIDE_UNDERLAYS=["fringe_R_motion_underlay","fringe_L_motion_underlay"];
const YV_SEATED_V15_IDS=[...YV_SEATED_V14_IDS,...YV_SEATED_SIDE_UNDERLAYS];
const YV_SEATED_FRINGE_SPECS=[
 ["fringe_R_eye_visible",YV_SEATED_SIDE_UNDERLAYS[0],247,40,2],
 ["fringe_center_tip_visible",YV_SEATED_FRINGE_UNDERLAY,265,40,3],
 ["fringe_L_eye_visible",YV_SEATED_SIDE_UNDERLAYS[1],230,29,2]
];
// Schema 16 uses the same 91 layers with original-coordinate alpha cleanup.
const YV_SEATED_BACKGROUND_SOURCE=[["tail_visible",728,352,291,468,588445665],["lower_leg_R",373,946,188,573,222263210],["lower_leg_L",475,948,184,586,3313797675],["body_remainder",22,0,985,1526,1693896377],["hair_back_L_visible",651,332,373,628,1368565607],["hair_back_R_visible",0,356,437,604,1757222788],["hair_ornament_L_visible",650,184,112,280,4168613097],["hair_ornament_R_visible",252,160,182,340,1693296012]];
const YV_SEATED_BACKGROUND_POLYGONS=[[[162.5,550],[196,519],[205.5,513.5],[193.5,530],[187.5,548],[184,568],[187.5,584.5],[167,591],[163,581.5],[163,570.5]],[[225,551.5],[236,527],[256.5,495],[272.5,489],[264,506.5],[253,522.5],[246,540],[245,560],[239,565.5],[226,569.5]],[[267,508],[277,491],[290,471.5],[287.5,486.5],[289.5,495.5],[300.5,499.5],[309,493.5],[314.5,482.5],[319.5,473],[327.5,469.5],[319.5,489],[309,508],[295,527.5],[280,542.5],[275,536],[272.5,522]],[[206.5,565.5],[224,565],[224.5,570.5],[210.5,571]],[[163,609.5],[172,604.5],[187,601],[190.5,611],[199.5,617.5],[184,628],[167.5,644],[154.5,661],[150.5,670],[151.5,651],[156,629.5]],[[178,645],[193,630.5],[211,620],[206,628],[198.5,640],[192,656],[188.5,672.5],[179.5,679],[175,675],[172.5,663.5]],[[93,682.5],[103,680.5],[105,691.5],[113,703],[123.5,709],[109,715],[97.5,709],[90.5,701.5],[90.5,687]],[[108,742.5],[127,735.5],[140.5,729.5],[130.5,740],[116,757.5],[102.5,777.5],[90.5,794],[86.5,807],[84,794],[87.5,777.5],[95,760]],[[114,777],[126.5,760],[139,747],[135,758.5],[127,774],[120,790],[116,807],[107,815.5],[99.5,820],[97.5,813],[103.5,795]],[[36.5,794],[54.5,797],[55.5,809.5],[62,823.5],[69,836],[69.5,840.5],[48.5,850],[37.5,843.5],[38,831.5],[33,820]],[[39,854],[65,842],[71.5,839],[67.5,854.5],[71,861.5],[51,873.5],[40,877.5],[40,867.5]],[[723.5,419],[770,375],[796,375],[799,382.5],[807.5,393.5],[814.5,406],[820,420.5],[823,437],[823.5,452],[822.5,464.5],[816.5,454.5],[809.5,443],[813,453],[815,465],[815,476],[813,485.5],[809,496],[803,503.5],[797,510],[800,502],[802,493.5],[802.5,485.5],[800,478.5],[800.5,488],[798.5,496.5],[793.5,507],[788,515],[782.5,520],[778.5,522.5],[777,513.5],[773.5,503.5],[768.5,493.5],[762.5,483],[755,472.5],[747,462.5],[738.5,450.5],[729.5,438]],[[724,431],[730.5,441],[738,452],[745.5,462.5],[753.5,473.5],[760.5,484.5],[766,495.5],[769.5,505.5],[771,515],[770,525],[766,521.5],[759.5,516],[753.5,510.5],[747,504.5],[747.5,497],[746.5,486.5],[744,475],[740,464],[734,450.5],[727.5,438.5]],[[721,456],[726.5,460.5],[732.5,469],[738,480.5],[742.5,491.5],[744,499.5],[744,501.5],[738.5,496.5],[733,490.5],[728,483],[722.5,474],[718.5,465]],[[737,516.5],[746,524],[755.5,530],[761.5,536],[752.5,546.5],[746.5,539.5],[741.5,530.5]],[[385,1098],[427,1098],[424.5,1137],[421.5,1178],[418.5,1217.5],[417,1250],[385,1250]],[[504,1163],[520,1163],[520,1250],[472.5,1250],[481,1224],[492.5,1194]],[[641,1106.5],[656,1106.5],[656,1250],[594,1250],[607.5,1216],[620,1181],[631.5,1145]],[[479.5,1349],[487.5,1345.5],[487.5,1408.5],[478.5,1408],[475.5,1394],[474,1378.5],[472,1364],[475.5,1359]],[[594,1378.5],[601.5,1370],[610.5,1379],[610.5,1510],[550,1530],[548.5,1521],[555.5,1508.5],[561,1490.5],[564.5,1473.5],[568.5,1455],[570.5,1434.5],[572,1428],[572.5,1407.5],[576.5,1397.5],[583.5,1385.5],[590.5,1380]]];
// v0.21 alpha refinement: packed original-coordinate runs, not a new illustration.
const YV_SEATED_BACKGROUND_V21_SOURCE={"tail_visible":[728,352,291,468,3433875830],"lower_leg_R":[373,946,188,573,3957411112],"lower_leg_L":[475,948,184,586,2065859446],"body_remainder":[22,0,985,1526,2640850436],"hair_back_L_visible":[651,332,373,628,1041777651],"hair_back_R_visible":[0,356,437,604,3507023983],"hair_ornament_L_visible":[650,184,112,280,2815924302],"hair_ornament_R_visible":[252,160,182,340,2452373337],"bangs_L_visible":[495,82,221,302,4243260623]};
const YV_SEATED_BACKGROUND_V21_RUNS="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A0BtjgHAc44DQI2OAcCTjgNArY4BuLOOA0DNjgG4044CQO2OAbjzjgJADY8CsBOPAkAtjwHQL48BsDOPAUBNjwOgU48BQG2PAqhzjwFAjY8BIJGPAaiTjwFArY8ByK+PASCxjwOYs48BQM2PAcDPjwEg0Y8BiNOPAqDTjwI47Y8BIPGPA5DzjwI4DZABwA+QApgTkAI4LZABwC+QA5AzkAI4TZADiFOQAjhtkAKwb5ACkHOQAjiNkAG4j5ADiJOQAjitkAKwr5AEgLOQAjjNkAKoz5ACiNOQAjjtkAGw75ADgPOQAjgNkQKoD5EDgBORAjgtkQKoL5EDeDORAjhNkQGoT5EEcFORAjhtkQOYb5EDeHORAzCNkQKgj5ECeJORAzCtkQOYr5EBGLGRA3CzkQIwzZEBSM2RA5DPkQEY0ZEBWNORA3DTkQIw7ZEBSO2RA5DvkQEY8ZEEYPORAjANkgOQD5IDaBOSAjAtkgOIL5IDaDOSAjBNkgOIT5IEWFOSAjBtkgOIb5IDYHOSAjCNkgSAj5IDYJOSAjCtkgOAr5IDWLOSAjDNkgR4z5IDWNOSAjDtkgR475IEUPOSAjANkwR4D5MDUBOTAjAtkwRwL5MDUDOTAyhNkwN4T5MFQFOTAyhtkwRwb5MDSHOTAyiNkwRwj5MDSJOTBCitkwRor5MFOLOTBCjNkwRoz5MDQNOTBCjtkwNo75MEOPOTBCgNlANoD5QEOBOUAygtlARgL5QDODOUAyhNlANgT5QBAFGUBShTlAIobZQEWG+UAQBxlAQwc5QCKI2UBVCPlAMwk5QCKK2UA1ivlAUgs5QCKM2UA1jPlAQo05QDIO2UA1DvlAQg85QDIA2VA1APlQUYE5UDIC2VBEgvlQQgM5UDIE2VBEBPlQQYU5UEIG2VA0hvlQH4cJUEGHOVBCCNlQNIj5UB+JCVAxiTlQQgrZUDQK+VAfiwlQQQs5UCIM2VATjNlQNAz5UB+NCVBBDTlQIg7ZUCQO+VAfjwlQMQ85UCIA2WATAPlgJAD5YFABOWAiAtlgM4L5YECDOWAiBNlgI4T5YDCFOWAiBtlgMwb5YF+HKWAxiNlgMoj5YEAJOWAxitlgMor5YDALOWAxjNlgMoz5YB8NCWAfDSlgMA05YEGO2WAyDvlgHw8JYE+PKWBBgNlwMgD5cB8BCXA/gSlwMYLZcCKC+XA/gylwIYTZcDGE+XA/BSlwMYbZcDGG+XA/BylwMYjZcBII+XAeCSlwPwkpcDGK2XASCvlwPospcDGM2XAxDPlwPo0pcDGO2XARjvlwHY8pcC8PKXAxgNmAIQD5gB4BKYAfASmAQQLZgCCC+YAeAymAHwMpgEEE2YARBPmALoUpgDEG2YARBvmAMQjZgBCI+YAxCtmAIAr5gDEM2YAQjPmAMQ7ZgB0PKYAxANmQL4DpkBwBKZAtASmQMQLZkBAC+ZA8gymQMQTZkCyFKZAhBtmQH4bpkB0HCZAbhymQLIcpkBEI2ZAfiOmQPAkpkBEK2ZAsCymQEQzZkB8M6ZAbDSmQLA0pkCEO2ZAujumQK48pkCEA2aAcgQmgK4EpoCEC2aAcgwmgK4MpoBGE2aAuBOmgKwUpoCsHKaAbCSmgHgrpoDoLKaARDNmgHYzpoCqNKaAgjtmgHY7poBwPCaAajymgEQDZsBwBCbAZgSmwGoEpsCuDCbAaAymwHQTpsBuFCbAaBSmwHQbpsCuHCbAaBymwK4kJsBCK2bAciwmwEIzZsByM6bArDQmwHI0JsCsPCbAcjwmwKwEJwCsDCc";
// v0.22: conservative one-pixel alpha refinement of the combined visible silhouette.
const YV_SEATED_EDGE_SOURCE={15:717596216,16:745767058,17:2737707269};
const YV_SEATED_EDGE_REGIONS=[[0,450,350,950],[240,175,435,365],[645,175,775,365],[715,350,1024,960],[370,1090,665,1536]];
const YV_SEATED_EDGE_IDS=Object.keys(YV_SEATED_BACKGROUND_V21_SOURCE);
const YV_SEATED_MAX=4000000;
const YV_SEATED_LABELS={hair_back_L_visible:"後ろ髪・左（可視部）",hair_back_R_visible:"後ろ髪・右（可視部）",hair_front_L_visible:"前側の毛束・左",hair_front_R_visible:"前側の毛束・右",sleeve_ribbon_L_visible:"袖リボン・左",sleeve_ribbon_R_visible:"袖リボン・右",obi_bow_visible:"帯の結び目",obi_bell_visible:"帯の鈴",hair_ornament_L_visible:"髪飾り・左",hair_ornament_R_visible:"髪飾り・右",body_remainder:"残りの本体",eye_L_patch:"目元・左",eye_R_patch:"目元・右",mouth_patch:"口元",ear_L_visible:"狐耳・左",ear_R_visible:"狐耳・右",hair_ahoge:"アホ毛",tail_visible:"尻尾",pendant_L:"袖先の房・左",pendant_R:"袖先の房・右",lower_leg_L:"膝下・左",lower_leg_R:"膝下・右"};
Object.assign(YV_SEATED_LABELS,{hand_R_visible:"手・右（可視部）",hand_L_visible:"手・左（可視部）",upper_arm_R_visible:"上腕・右（可視部）",upper_arm_L_visible:"上腕・左（可視部）",chest_kimono_visible:"胸元の着物",sleeve_R_visible:"袖・右（可視部）",sleeve_L_visible:"袖・左（可視部）",kimono_hem_visible:"着物の前裾",drape_R_visible:"垂れ布・右",drape_L_visible:"垂れ布・左"});
Object.assign(YV_SEATED_LABELS,{hair_pin_visible:"小さな髪飾り（可視部）",face_skin_visible:"顔の肌（粗分離）",neck_visible:"首（可視部）",bangs_center_visible:"前髪・中央（可視部）",bangs_R_visible:"前髪・右（可視部）",bangs_L_visible:"前髪・左（可視部）",upper_leg_R_visible:"膝上・右（可視部）",upper_leg_L_visible:"膝上・左（可視部）"});
Object.assign(YV_SEATED_LABELS,{eye_R_iris_visible:"虹彩・右（可視部）",eye_L_iris_visible:"虹彩・左（可視部）",eye_R_lash_visible:"まつげ・右（可視部）",eye_L_lash_visible:"まつげ・左（可視部）",eye_R_white_visible:"白目・右（可視部）",eye_L_white_visible:"白目・左（可視部）",mouth_teeth_visible:"歯（可視部）",mouth_inner_visible:"口内（可視部）"});
Object.assign(YV_SEATED_LABELS,{eye_R_sclera_fill:"白目下地・右（補完）",eye_L_sclera_fill:"白目下地・左（補完）",eye_R_iris_full:"虹彩全体・右（補完）",eye_L_iris_full:"虹彩全体・左（補完）"});
Object.assign(YV_SEATED_LABELS,{eye_R_lid_1:"まぶた・右（浅い半目）",eye_R_lid_2:"まぶた・右（深い半目）",eye_R_lid_3:"まぶた・右（閉眼）",eye_L_lid_1:"まぶた・左（浅い半目）",eye_L_lid_2:"まぶた・左（深い半目）",eye_L_lid_3:"まぶた・左（閉眼）"});
Object.assign(YV_SEATED_LABELS,{mouth_closed_overlay:"閉じ口（補完）",mouth_small_overlay:"小さな開口",mouth_round_overlay:"丸い開口",forehead_fill_estimate:"額の下地（推定・参考）",brow_R_estimate:"眉・右（推定・参考）",brow_L_estimate:"眉・左（推定・参考）"});
for(const side of ["R","L"])for(const [name,label] of [["skin_clean","目元の肌下地"],["aperture_original","眼球・原画可視部"],["lash_mesh","まつげ・変形用"],["hair_foreground","目元の手前毛束"]])YV_SEATED_LABELS["eye_"+side+"_"+name]=label+"・"+(side==="R"?"右":"左");
Object.assign(YV_SEATED_LABELS,{fringe_R_eye_visible:"目元の細い前髪・右（原画切抜き）",fringe_center_tip_visible:"中央前髪の毛先（原画切抜き）",fringe_L_eye_visible:"目元の細い前髪・左（原画切抜き）"});
Object.assign(YV_SEATED_LABELS,{cheek_lock_R_visible:"頬の毛束・右（原画切抜き）",cheek_lock_L_visible:"頬の毛束・左（原画切抜き）",bangs_inner_R_visible:"前髪内側・右（原画切抜き）"});
Object.assign(YV_SEATED_LABELS,{forehead_R_visible:"額の露出した肌・右（原画）",forehead_L_visible:"額の露出した肌・左（原画）",brow_R_original_sample:"眉の原画参考・右（髪を含む）",brow_L_original_sample:"眉の原画参考・左（髪を含む）"});
Object.assign(YV_SEATED_LABELS,{jaw_hair_R_visible:"あご周辺の髪・右（原画）",jaw_hair_L_visible:"頬の外側の髪・左（原画）",face_base_clean_estimate:"顔の下地（隠れ部分推定・参考）",face_base_original_pixels:"顔の下地に使用した原画の肌",brow_R_pigment_sample:"眉の色抽出・右（参考）",brow_L_pigment_sample:"眉の色抽出・左（参考）"});
function seatedDebugGroup(model,mode){
 const groups={
  outerhair:id=>/^hair_(back|front)_[RL]_visible$/.test(id)||id==="hair_ahoge",
  earsTail:id=>/^ear_[RL]_visible$/.test(id)||id==="tail_visible",
  ornaments:id=>/^pendant_[RL]$|^hair_ornament_[RL]_visible$|^obi_(bow|bell)_visible$|^sleeve_ribbon_[RL]_visible$|^hair_pin_visible$/.test(id),
  clothes:id=>/^(chest_kimono|sleeve_[RL]|kimono_hem|drape_[RL])_visible$/.test(id),
  limbs:id=>/^(hand|upper_arm|upper_leg)_[RL]_visible$|^lower_leg_[RL]$/.test(id),
  underlays:id=>id===YV_SEATED_FRINGE_UNDERLAY||YV_SEATED_SIDE_UNDERLAYS.includes(id)
 };
 if(Object.prototype.hasOwnProperty.call(groups,mode))return model.layers.filter(l=>groups[mode](l.id));
 return model.layers.filter(l=>mode==="skin"?l.id==="face_skin_visible"||YV_SEATED_FOREHEAD_IDS.includes(l.id):mode==="fringe"?l.id.startsWith("bangs_")||YV_SEATED_FRINGE_IDS.includes(l.id)||YV_SEATED_REFINED_IDS.includes(l.id)||YV_SEATED_JAW_HAIR_IDS.includes(l.id):mode==="brows"?YV_SEATED_BROW_SAMPLE_IDS.includes(l.id):mode==="facebase"?l.id===YV_SEATED_FACE_BASE_IDS[0]:mode==="faceoriginal"?l.id===YV_SEATED_FACE_BASE_IDS[1]:mode==="browpigment"?YV_SEATED_BROW_PIGMENT_IDS.includes(l.id):mode==="eyes"?/^eye_[RL]_(patch|iris_visible|lash_visible|white_visible)$/.test(l.id):false);
}
YV_SEATED_LABELS[YV_SEATED_FRINGE_UNDERLAY]="中央前髪の隠れ肌（移動試験専用）";
Object.assign(YV_SEATED_LABELS,{fringe_R_motion_underlay:"右前髪の隠れ肌（移動試験専用）",fringe_L_motion_underlay:"左前髪の隠れ肌（移動試験専用）"});
function seatedLayerLabel(id){return YV_SEATED_LABELS[id]||id;}
function seatedInside(x,y,poly){
 let hit=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
 }
 return hit;
}
// Partition each pixel exactly once. Browser converter supports v4 only.
function seatedPartitionPixels(data,w,h,x,y,rules){
 const rest=new Uint8ClampedArray(data),parts=[];
 for(const [id,poly] of rules){
  const pixels=new Uint8ClampedArray(data.length);let minX=w,minY=h,maxX=-1,maxY=-1;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=(j*w+i)*4;
   if(!rest[k+3]||!seatedInside(x+i+.5,y+j+.5,poly))continue;
   pixels.set(rest.subarray(k,k+4),k);rest.fill(0,k,k+4);
   minX=Math.min(minX,i);minY=Math.min(minY,j);maxX=Math.max(maxX,i);maxY=Math.max(maxY,j);
  }
  if(maxX<0)throw Error("分離対象が空です: "+id);
  parts.push({id,pixels,box:[minX,minY,maxX+1,maxY+1]});
 }
 return {rest,parts};
}
async function seatedUpgradeFace(pack){
 seatedValidate(pack);
 if(pack.schemaVersion!==4)throw Error("40レイヤーのv0.7モデルのみ変換できます");
 const model=await seatedLoad(pack),layers=[];
 for(let i=0;i<pack.layers.length;i++){
  const l=pack.layers[i],rules=YV_SEATED_FACE_RULES[l.id];
  if(!rules){layers.push(l);continue;}
  const c=document.createElement("canvas");c.width=l.w;c.height=l.h;const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(model.layers[i].img,0,0);
  const input=ctx.getImageData(0,0,l.w,l.h);
  const {rest,parts}=seatedPartitionPixels(input.data,l.w,l.h,l.x,l.y,rules);
  function png(pixels,box){ctx.putImageData(new ImageData(pixels,l.w,l.h),0,0);if(!box)return c.toDataURL("image/png");const out=document.createElement("canvas");const [x,y,r,b]=box;out.width=r-x;out.height=b-y;out.getContext("2d").putImageData(ctx.getImageData(x,y,r-x,b-y),0,0);return out.toDataURL("image/png");}
  layers.push({...l,png:png(rest)});
  for(const p of parts){const [x,y,r,b]=p.box;layers.push({id:p.id,x:l.x+x,y:l.y+y,w:r-x,h:b-y,pivot:[l.x+(x+r)/2,l.y+(y+b)/2],png:png(p.pixels,p.box)});}
 }
 return seatedValidate({...pack,schemaVersion:5,layers});
}
function seatedValidate(pack){
 const ids=pack?.schemaVersion===1?YV_SEATED_IDS:pack?.schemaVersion===2?YV_SEATED_V2_IDS:pack?.schemaVersion===3?YV_SEATED_V3_IDS:pack?.schemaVersion===4?YV_SEATED_V4_IDS:pack?.schemaVersion===5?YV_SEATED_V5_IDS:pack?.schemaVersion===6?YV_SEATED_V6_IDS:pack?.schemaVersion===7?YV_SEATED_V7_IDS:pack?.schemaVersion===8?YV_SEATED_V8_IDS:pack?.schemaVersion===9?YV_SEATED_V9_IDS:pack?.schemaVersion===10?YV_SEATED_V10_IDS:pack?.schemaVersion===11?YV_SEATED_V11_IDS:pack?.schemaVersion===12?YV_SEATED_V12_IDS:pack?.schemaVersion===13?YV_SEATED_V13_IDS:pack?.schemaVersion===14?YV_SEATED_V14_IDS:(pack?.schemaVersion===15||pack?.schemaVersion===16||pack?.schemaVersion===17||pack?.schemaVersion===18||pack?.schemaVersion===19||pack?.schemaVersion===20)?YV_SEATED_V15_IDS:null;
 if(!pack||pack.kind!=="yuzuki-seated"||!ids||pack.width!==1024||pack.height!==1536||!Array.isArray(pack.layers)||pack.layers.length!==ids.length)throw Error("座りモデルの形式が違います");
 let bytes=0;
 for(let i=0;i<pack.layers.length;i++){
  const l=pack.layers[i];
  if(!l||l.id!==ids[i]||![l.x,l.y,l.w,l.h].every(Number.isInteger)||l.x<0||l.y<0||l.w<1||l.h<1||l.x+l.w>1024||l.y+l.h>1536||!Array.isArray(l.pivot)||l.pivot.length!==2||!l.pivot.every(Number.isFinite)||l.pivot[0]<0||l.pivot[0]>1024||l.pivot[1]<0||l.pivot[1]>1536||typeof l.png!=="string"||!l.png.startsWith("data:image/png;base64,"))throw Error("座りモデルのレイヤーが不正です: "+i);
  bytes+=l.png.length;if(bytes>YV_SEATED_MAX)throw Error("座りモデルが大きすぎます");
 }
 return pack;
}
function seatedBackgroundHash(value){
 let h=2166136261;
 for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619)>>>0;
 return h;
}
// Restrict automatic cleanup to the exact known source textures and bounds.
// Unknown/custom schema-15 packs are never altered.
function seatedCanCleanBackground(pack){
 return pack.schemaVersion===15&&YV_SEATED_BACKGROUND_SOURCE.every(([id,x,y,w,h,hash])=>{
  const l=pack.layers.find(v=>v.id===id);
  return !!l&&l.x===x&&l.y===y&&l.w===w&&l.h===h&&seatedBackgroundHash(l.png)===hash;
 });
}
function seatedBackgroundMask(){
 const mask=new Uint8Array(1024*1536);
 for(const p of YV_SEATED_BACKGROUND_POLYGONS){
  const x0=Math.max(0,Math.floor(Math.min(...p.map(v=>v[0])))),x1=Math.min(1024,Math.ceil(Math.max(...p.map(v=>v[0]))));
  const y0=Math.max(0,Math.floor(Math.min(...p.map(v=>v[1])))),y1=Math.min(1536,Math.ceil(Math.max(...p.map(v=>v[1]))));
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(seatedInside(x+.5,y+.5,p))mask[y*1024+x]=1;
 }
 return mask;
}
function seatedClearBackgroundLayer(ctx,layer,mask){
 // Integer-aligned runs; no RGB repainting, scaling, or changes to pivots.
 let count=0;
 for(let y=0;y<layer.h;y++){
  const row=(layer.y+y)*1024+layer.x;
  for(let x=0;x<layer.w;){
   if(!mask[row+x]){x++;continue;}
   const start=x;while(x<layer.w&&mask[row+x])x++;
   ctx.clearRect(start,y,x-start,1);count+=x-start;
  }
 }
 return count;
}
function seatedBackgroundV21Mask(){
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",bytes=[];
 let v=0,bits=0;
 for(const ch of YV_SEATED_BACKGROUND_V21_RUNS){
  const n=alphabet.indexOf(ch);if(n<0)throw Error("背景マスク不正");
  v=(v<<6)|n;bits+=6;if(bits>=8){bits-=8;bytes.push((v>>>bits)&255);}
 }
 if(bytes.length!==1236*4)throw Error("背景マスク長不正");
 const mask=new Uint8Array(1024*1536);
 for(let i=0;i<bytes.length;i+=4){
  const q=(bytes[i]|bytes[i+1]<<8|bytes[i+2]<<16|bytes[i+3]<<24)>>>0;
  const y=q>>>21,x=(q>>>11)&1023,n=q&2047;
  if(y>=1536||!n||x+n>1024)throw Error("背景マスク範囲不正");
  mask.fill(1,y*1024+x,y*1024+x+n);
 }
 return mask;
}
function seatedCanCleanBackgroundV21(pack,oldClean=seatedCanCleanBackground(pack)){
 if(pack.schemaVersion!==16&&!(pack.schemaVersion===15&&oldClean))return false;
 const source=pack.schemaVersion===16?YV_SEATED_BACKGROUND_V21_SOURCE:{bangs_L_visible:YV_SEATED_BACKGROUND_V21_SOURCE.bangs_L_visible};
 return Object.entries(source).every(([id,[x,y,w,h,hash]])=>{
  const l=pack.layers.find(v=>v.id===id);
  return !!l&&l.x===x&&l.y===y&&l.w===w&&l.h===h&&seatedBackgroundHash(l.png)===hash;
 });
}
function seatedApplyBackgroundCleanup(layers,mask,canvasFactory=()=>document.createElement("canvas"),ids=new Set(YV_SEATED_BACKGROUND_SOURCE.map(v=>v[0]))){
 return layers.map(l=>{
  if(!ids.has(l.id))return l;
  const c=canvasFactory();c.width=l.w;c.height=l.h;const ctx=c.getContext("2d");
  ctx.drawImage(l.img,0,0);seatedClearBackgroundLayer(ctx,l,mask);
  return {...l,img:c};
 });
}
function seatedEdgeSignature(pack){
 return seatedBackgroundHash(pack.layers.map(l=>[l.id,l.x,l.y,l.w,l.h,l.pivot.join(","),seatedBackgroundHash(l.png)].join(":")).join("|"));
}
function seatedCanRefineEdge(pack,backgroundRefined=false){
 return (pack.schemaVersion===17||((pack.schemaVersion===15||pack.schemaVersion===16)&&backgroundRefined))&&seatedEdgeSignature(pack)===YV_SEATED_EDGE_SOURCE[pack.schemaVersion];
}
// Read combined silhouette, never smooth internal cutout boundaries.
// Require an adjacent fully surrounded core, protecting thin isolated strands.
function seatedEdgeFactors(occ,w=1024,h=1536,regions=YV_SEATED_EDGE_REGIONS){
 const counts=new Uint8Array(w*h),core=new Uint8Array(w*h),out=new Uint8Array(w*h).fill(255);
 const at=(x,y)=>x>=0&&x<w&&y>=0&&y<h?occ[y*w+x]:0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;if(occ[i]<250)continue;
  let n=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&at(x+dx,y+dy)>=250)n++;
  counts[i]=n;core[i]=n===8?1:0;
 }
 const isCore=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&core[y*w+x]===1;
 for(const [x0,y0,x1,y1] of regions)for(let y=Math.max(0,y0);y<Math.min(h,y1);y++)for(let x=Math.max(0,x0);x<Math.min(w,x1);x++){
  const i=y*w+x,n=counts[i];if(occ[i]<250||n<4||n>7)continue;
  if(at(x-1,y)&&at(x+1,y)&&at(x,y-1)&&at(x,y+1))continue;
  if(!(isCore(x-1,y)||isCore(x+1,y)||isCore(x,y-1)||isCore(x,y+1)))continue;
  out[i]=[199,217,235,245][n-4];
 }
 return out;
}
function seatedEdgeApplyPixels(data,layer,factors,stride=1024){
 let changed=0;
 for(let y=0;y<layer.h;y++)for(let x=0;x<layer.w;x++){
  const i=(y*layer.w+x)*4+3,f=factors[(layer.y+y)*stride+layer.x+x];
  if(f===255||!data[i])continue;
  const next=Math.floor((data[i]*f+127)/255);
  if(next!==data[i]){data[i]=next;changed++;}
 }
 return changed;
}
function seatedApplyEdgeRefinement(layers,canvasFactory=()=>document.createElement("canvas")){
 const occ=new Uint8Array(1024*1536),visibleIds=new Set([...YV_SEATED_V5_IDS,...YV_SEATED_FRINGE_IDS,...YV_SEATED_REFINED_IDS,...YV_SEATED_FOREHEAD_IDS,...YV_SEATED_JAW_HAIR_IDS]);
 const ids=new Set(YV_SEATED_EDGE_IDS),candidates=new Map(),scratch=canvasFactory();
 for(const l of layers){
  if(!visibleIds.has(l.id))continue;
  scratch.width=l.w;scratch.height=l.h;
  const ctx=scratch.getContext("2d",{willReadFrequently:true});ctx.drawImage(l.img,0,0);
  const pixels=ctx.getImageData(0,0,l.w,l.h);
  for(let y=0;y<l.h;y++)for(let x=0;x<l.w;x++){
   const k=(l.y+y)*1024+l.x+x;
   occ[k]=Math.max(occ[k],pixels.data[(y*l.w+x)*4+3]);
  }
  if(ids.has(l.id))candidates.set(l.id,pixels);
 }
 const factors=seatedEdgeFactors(occ);
 return layers.map(l=>{
  const pixels=candidates.get(l.id);if(!pixels||!seatedEdgeApplyPixels(pixels.data,l,factors))return l;
  const c=canvasFactory();c.width=l.w;c.height=l.h;c.getContext("2d").putImageData(pixels,0,0);
  return {...l,img:c};
 });
}
async function seatedLoad(pack){
 seatedValidate(pack);
 const layers=await Promise.all(pack.layers.map(l=>new Promise((resolve,reject)=>{
  const img=new Image();img.onload=()=>img.naturalWidth===l.w&&img.naturalHeight===l.h?resolve({...l,img}):reject(Error("画像サイズ不一致: "+l.id));img.onerror=()=>reject(Error("画像を読み込めません: "+l.id));img.src=l.png;
 })));
 const clean=seatedCanCleanBackground(pack),refine=seatedCanCleanBackgroundV21(pack,clean);
 let result=clean?seatedApplyBackgroundCleanup(layers,seatedBackgroundMask()):layers;
 if(refine)result=seatedApplyBackgroundCleanup(result,seatedBackgroundV21Mask(),undefined,new Set(Object.keys(YV_SEATED_BACKGROUND_V21_SOURCE)));
 const edge=seatedCanRefineEdge(pack,refine);
 if(edge)result=seatedApplyEdgeRefinement(result);
 return {layers:result,schemaVersion:edge?18:refine?17:clean?16:pack.schemaVersion,backgroundCleanup:clean||pack.schemaVersion>=16,edgeAlphaCleanup:edge||pack.schemaVersion>=18,hairMatteRefined:pack.schemaVersion>=19,fullMatteRefined:pack.schemaVersion===20};
}
function seatedActive(cfg,model){return !!(cfg.fullBody&&cfg.seatedMode&&model);}
const yvSeatClamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(v)?v:0));
function seatedMesh(w,h,cy,amount,n=4){
 const a=yvSeatClamp(amount,-.68,.18),center=yvSeatClamp(cy,0,h);
 const points=[];
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  const x=w*i/n,y=h*j/n,weight=i===0||i===n||j===0||j===n?0:Math.sin(Math.PI*i/n)*Math.sin(Math.PI*j/n);
  points.push({x,y,u:x,v:y+(y-center)*a*weight});
 }
 const triangles=[];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;
  triangles.push([points[a],points[b],points[d]],[points[a],points[d],points[c]]);
 }
 return triangles;
}
function seatedDrawPatch(ctx,l,amount){
 const {img,x,y,w,h,pivot}=l;
 ctx.drawImage(img,x,y,w,h);
 if(Math.abs(amount)<.015)return;
 ctx.save();ctx.translate(x,y);
 for(const [a,b,c] of seatedMesh(w,h,pivot[1]-y,amount)){
  const dx1=b.x-a.x,dy1=b.y-a.y,dx2=c.x-a.x,dy2=c.y-a.y,det=dx1*dy2-dx2*dy1;
  const v1=b.v-a.v,v2=c.v-a.v,B=(v1*dy2-v2*dy1)/det,D=(dx1*v2-dx2*v1)/det,F=a.v-B*a.x-D*a.y;
  ctx.save();ctx.beginPath();ctx.moveTo(a.u,a.v);ctx.lineTo(b.u,b.v);ctx.lineTo(c.u,c.v);ctx.closePath();ctx.clip();ctx.transform(1,B,0,D,0,F);ctx.drawImage(img,0,0,w,h);ctx.restore();
 }
 ctx.restore();
}
function seatedPose(t,mood,voice=0,blink=false,pet=0,cfg={},moving=true){
 if(!moving)return {ears:[0,0],hair:0,pendants:[0,0],legs:[0,0],eye:0,mouth:0};
 const l=yvSeatClamp(voice,0,1),p=yvSeatClamp(pet,0,1);
 const gain=(mood==="sleeping"?.12:mood==="sad"?.35:mood==="happy"?1.35:1)*(1-.65*p);
 return {ears:[Math.sin(t*2.4)*.8*gain,Math.sin(t*2.4+.9)*.8*gain],hair:cfg.hairMotion?Math.sin(t*2.7)*1.2*gain:0,pendants:cfg.accessoryMotion?[Math.sin(t*2.1)*1.7*gain,Math.sin(t*2.1+.8)*1.7*gain]:[0,0],legs:cfg.legMotion?[Math.sin(t*2.3)*.65*gain,Math.sin(t*2.3+Math.PI)*.65*gain]:[0,0],eye:cfg.lipSync&&(blink||mood==="sleeping"||p>.75)?-.68:0,mouth:cfg.lipSync?-.42+.6*l:0};
}
function seatedGazeOffset(x,y){
 return [Math.round(yvSeatClamp(x,-1,1)*3),Math.round(yvSeatClamp(y,-1,1)*2)];
}
// Reconstruct only inside the eye opening. Source-atop retains the sclera
// alpha mask, so iris pixels cannot cross the eyelid boundary.
function seatedDrawGaze(ctx,model,gaze,excludedId,lids,continuous=false){
 if(!(model.schemaVersion>=6)||!gaze)return;
 const [dx,dy]=seatedGazeOffset(...gaze);
 if(!dx&&!dy)return;
 for(const [i,side] of ["R","L"].entries()){
  if(continuous&&yvSeatClamp(lids?.[i],0,1)>0)continue;
  // Fully closed lids need no reconstructed iris beneath them. This also avoids edge ghosts.
  if(model.schemaVersion>=7&&Array.isArray(lids)&&seatedLidStage(lids[i])===3&&excludedId!=="eye_"+side+"_lid_3")continue;
  const base=model.layers.find(l=>l.id==="eye_"+side+"_sclera_fill"),iris=model.layers.find(l=>l.id==="eye_"+side+"_iris_full");
  if(!base||!iris||[base.id,iris.id].includes(excludedId))continue;
  if(!model.gazeCanvas)model.gazeCanvas=document.createElement("canvas");
  const c=model.gazeCanvas;if(c.width!==base.w||c.height!==base.h){c.width=base.w;c.height=base.h;}
  const g=c.getContext("2d");g.globalCompositeOperation="source-over";g.clearRect(0,0,c.width,c.height);
  g.drawImage(base.img,0,0);
  g.globalCompositeOperation="source-atop";
  g.drawImage(iris.img,iris.x-base.x+dx,iris.y-base.y+dy);
  g.globalCompositeOperation="source-over";
  ctx.drawImage(c,base.x,base.y);
 }
}
// 0=open, 1=closed. Fast closing, short hold, slower opening.
function seatedBlinkAmount(now,until){
 const remaining=until-now;
 if(!Number.isFinite(remaining)||remaining<=0||remaining>YV_SEATED_BLINK_MS)return 0;
 const elapsed=YV_SEATED_BLINK_MS-remaining;
 return elapsed<95?elapsed/95:elapsed<145?1:(YV_SEATED_BLINK_MS-elapsed)/115;
}
function seatedLidStage(amount){return Math.round(yvSeatClamp(amount,0,1)*3);}
function seatedDrawLids(ctx,model,lids,excludedId){
 if(!(model.schemaVersion>=7)||!Array.isArray(lids))return;
 for(const [i,side] of ["R","L"].entries()){
  const stage=seatedLidStage(lids[i]);if(!stage)continue;
  const id="eye_"+side+"_lid_"+stage;
  if(id===excludedId)continue;
  const l=model.layers.find(l=>l.id===id);
  if(l)ctx.drawImage(l.img,l.x,l.y,l.w,l.h);
 }
}
// Audio envelope, not phoneme recognition. Hysteresis reduces chatter.
function seatedMouthStage(level,active,previous="closed"){
 if(!active)return "closed";
 const v=yvSeatClamp(level,0,1);
 if(v<(previous==="closed"?.12:.08))return "closed";
 if(v>(previous==="open"?.42:.55))return "open";
 return "small";
}
function seatedDrawMouth(ctx,model,shape,excludedId){
 if(!(model.schemaVersion>=8)||!["closed","small","round"].includes(shape))return;
 const id="mouth_"+shape+"_overlay";
 if(id===excludedId)return;
 const l=model.layers.find(l=>l.id===id);
 if(l)ctx.drawImage(l.img,l.x,l.y,l.w,l.h);
}
// Pure keyform calculation. Coordinates are in the original 1024x1536 space.
function seatedEyeKeyform(side,amount){
 const k=YV_SEATED_EYE_KEYS[side];if(!k)return null;
 const a=yvSeatClamp(amount,0,1);
 return {xs:k.xs,top:k.top,curve:k.top.map((y,i)=>y+(k.close[i]-y)*a),scale:1-.52*a,blend:Math.min(1,a/.16),aperture:Math.min(1,(1-a)/.12)};
}
// Each strip shares its boundary vertices with the next one. Its affine map
// follows the upper eyelash keyform and continuously compresses its thickness.
function seatedEyeStrips(key,x,w){
 const xs=[x,...key.xs.filter(v=>v>x&&v<x+w),x+w];
 function at(arr,q){const k=key.xs;if(q<=k[0])return arr[0];if(q>=k[k.length-1])return arr[arr.length-1];let i=0;while(k[i+1]<q)i++;return arr[i]+(arr[i+1]-arr[i])*(q-k[i])/(k[i+1]-k[i]);}
 return xs.slice(0,-1).map((u,i)=>{const v=xs[i+1],a=at(key.curve,u)-key.scale*at(key.top,u),b=at(key.curve,v)-key.scale*at(key.top,v),slope=(b-a)/(v-u);return {x:u,w:v-u,slope,offset:a-slope*u,scale:key.scale};});
}
function seatedDrawContinuousEyes(ctx,model,pose,excludedId){
 for(const [i,side] of ["R","L"].entries()){
  const amount=yvSeatClamp(pose.lids?.[i],0,1);if(!amount)continue;
  const get=name=>model.layers.find(l=>l.id==="eye_"+side+"_"+name&&l.id!==excludedId);
  const skin=get("skin_clean"),eye=get("aperture_original"),lash=get("lash_mesh"),hair=get("hair_foreground");
  if(!skin)continue;
  const key=seatedEyeKeyform(side,amount);
  if(!model.eyeRigCanvas)model.eyeRigCanvas=document.createElement("canvas");
  const c=model.eyeRigCanvas;if(c.width!==skin.w||c.height!==skin.h){c.width=skin.w;c.height=skin.h;}
  const g=c.getContext("2d");g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation="source-over";g.clearRect(0,0,c.width,c.height);g.translate(-skin.x,-skin.y);
  const draw=l=>{if(l)g.drawImage(l.img,l.x,l.y,l.w,l.h);};
  draw(skin);
  if(eye&&key.aperture>0){
   g.save();g.beginPath();g.moveTo(skin.x,key.curve[0]+1);
   for(let n=0;n<key.xs.length;n++)g.lineTo(key.xs[n],key.curve[n]+1);
   g.lineTo(skin.x+skin.w,key.curve[key.curve.length-1]+1);g.lineTo(skin.x+skin.w,skin.y+skin.h);g.lineTo(skin.x,skin.y+skin.h);g.closePath();g.clip();g.globalAlpha=key.aperture;draw(eye);
   // The same masked iris reconstruction used by the existing gaze rig.
   const [dx,dy]=seatedGazeOffset(...(Array.isArray(pose.gaze)?pose.gaze:[0,0]));
   const base=get("sclera_fill"),iris=get("iris_full");
   if((dx||dy)&&base&&iris){
    if(!model.gazeCanvas)model.gazeCanvas=document.createElement("canvas");
    const q=model.gazeCanvas;if(q.width!==base.w||q.height!==base.h){q.width=base.w;q.height=base.h;}
    const h=q.getContext("2d");h.globalCompositeOperation="source-over";h.clearRect(0,0,q.width,q.height);h.drawImage(base.img,0,0);h.globalCompositeOperation="source-atop";h.drawImage(iris.img,iris.x-base.x+dx,iris.y-base.y+dy);h.globalCompositeOperation="source-over";g.drawImage(q,base.x,base.y);
   }
   g.restore();
  }
  if(lash)for(const seg of seatedEyeStrips(key,lash.x,lash.w)){
   g.save();g.beginPath();g.rect(seg.x,skin.y,seg.w,skin.h);g.clip();g.transform(1,seg.slope,0,seg.scale,0,seg.offset);draw(lash);g.restore();
  }
  // Original visible foreground strands are painted last, not the rough whole bangs.
  draw(hair);g.restore();
  ctx.save();ctx.globalAlpha=key.blend;ctx.drawImage(c,skin.x,skin.y);ctx.restore();
 }
}
// Integrated foreground hair: only move strands with an existing local underlay.
function seatedFringePlan(model,amounts,excludedId=null){
 if(model.schemaVersion<15||!Array.isArray(amounts))return [];
 return YV_SEATED_FRINGE_SPECS.map((spec,i)=>{
  const hair=model.layers.find(l=>l.id===spec[0]),under=model.layers.find(l=>l.id===spec[1]);
  const amount=yvSeatClamp(amounts[i],-1,1);
  return {spec,hair,under,amount};
 }).filter(p=>p.hair&&p.under&&p.hair.id!==excludedId&&p.amount!==0&&p.hair.y+p.hair.h>p.spec[2]);
}
// Three contiguous affine strips: fixed root, continuous shear, fixed tip shift.
// Use the whole source texture in each clipped strip to avoid row sampling gaps.
function seatedFringeStrips(hair,amount,spec){
 const top=hair.y,end=top+hair.h,root=spec[2],tip=root+spec[3],shift=yvSeatClamp(amount,-1,1)*spec[4],slope=shift/spec[3];
 const cuts=[top,...[root,tip].filter(v=>v>top&&v<end),end];
 return cuts.slice(0,-1).map((y,i)=>{
  const end=cuts[i+1],mid=(y+end)/2;
  return {y,h:end-y,k:mid<root||mid>tip?0:slope,offset:mid<root?0:mid>tip?shift:-slope*root};
 });
}
function seatedDrawFringeSmooth(ctx,part){
 const {hair:h,amount,spec}=part;
 for(const seg of seatedFringeStrips(h,amount,spec)){
  ctx.save();ctx.beginPath();ctx.rect(h.x-spec[4]-1,seg.y,h.w+2*spec[4]+2,seg.h);ctx.clip();
  ctx.transform(1,0,seg.k,1,seg.offset,0);ctx.drawImage(h.img,h.x,h.y,h.w,h.h);ctx.restore();
 }
}
function seatedFringeIdle(t,mood,voice=0,pet=0){
 const time=Number.isFinite(t)?t:0;
 const gain=(mood==="sleeping"?.12:mood==="sad"?.35:mood==="happy"?.85:.55)*(1-.65*yvSeatClamp(pet,0,1))*(.8+.2*yvSeatClamp(voice,0,1));
 return [0,.65,1.15].map((phase,i)=>gain*Math.sin(time*(2.1+i*.17)+phase));
}
// Secondary motion for already supported seated partitions only.
// Each channel follows its bounded target with independent inertia. A pause,
// model switch or disabled channel must not retain stale velocity.
const YV_SEATED_SPRINGS={ears:[85,12,1.8],hair:[55,9,2.2],pendants:[36,7,3.5],fringe:[62,10,1]};
function seatedPhysicsStep(previous,now,pose,cfg={},enabled=true){
 if(!enabled||!Number.isFinite(now))return {state:null,pose};
 const valid=previous&&now>=previous.last&&now-previous.last<=250;
 const dt=valid?(now-previous.last)/1000:0;
 const next={...pose},channels={};
 for(const [key,[k,d,limit]] of Object.entries(YV_SEATED_SPRINGS)){
  if(pose[key]===undefined)continue;
  const on=key==="ears"||(key==="hair"?cfg.hairMotion:key==="pendants"?cfg.accessoryMotion:cfg.hairMotion&&cfg.seatedFringeMotion);
  const scalar=key==="hair",values=scalar?[pose[key]]:pose[key];
  channels[key]=values.map((value,i)=>{
   const target=on?Math.max(-limit,Math.min(limit,Number.isFinite(value)?value:0)):0;
   const prior=valid&&on?previous.channels[key]?.[i]:null;
   if(!prior)return [target,0];
   let [x,v]=prior;
   const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps;
   for(let j=0;j<steps;j++){
    v+=(k*(target-x)-d*v)*h;x+=v*h;
    if(Math.abs(x)>limit){x=Math.sign(x)*limit;if(Math.sign(v)===Math.sign(x))v=0;}
   }
   return [x,v];
  });
  const result=channels[key].map(pair=>pair[0]);
  next[key]=scalar?result[0]:result;
 }
 return {state:{last:now,channels},pose:next};
}
function seatedDraw(ctx,model,pose,native=false,excludedId=null){
 ctx.clearRect(0,0,native?1024:512,native?1536:768);ctx.save();if(!native)ctx.scale(.5,.5);
 for(const l of model.layers){
  if(l.id===excludedId||YV_SEATED_GAZE_IDS.includes(l.id)||YV_SEATED_LID_IDS.includes(l.id)||YV_SEATED_MOUTH_IDS.includes(l.id)||YV_SEATED_REFERENCE_IDS.includes(l.id)||YV_SEATED_EYE_RIG_IDS.includes(l.id)||YV_SEATED_FRINGE_IDS.includes(l.id)||YV_SEATED_REFINED_IDS.includes(l.id)||YV_SEATED_BROW_SAMPLE_IDS.includes(l.id)||YV_SEATED_JAW_HAIR_IDS.includes(l.id)||YV_SEATED_FACE_BASE_IDS.includes(l.id)||YV_SEATED_BROW_PIGMENT_IDS.includes(l.id)||l.id===YV_SEATED_FRINGE_UNDERLAY||YV_SEATED_SIDE_UNDERLAYS.includes(l.id))continue;
  const {id,img,x,y,w,h,pivot}=l;
  if(!(model.schemaVersion>=5)&&(id==="eye_R_patch"||id==="eye_L_patch")){seatedDrawPatch(ctx,l,pose.eye);continue;}
  if(!(model.schemaVersion>=5)&&id==="mouth_patch"){seatedDrawPatch(ctx,l,pose.mouth);continue;}
  const i=id.includes("_R")?0:1;
  let angle=id.startsWith("ear_")?pose.ears[i]:id==="hair_ahoge"?pose.hair:id.startsWith("pendant_")?pose.pendants[i]:0;
  ctx.save();
  if(id.startsWith("lower_leg_")){
   const k=Math.tan(pose.legs[i]*Math.PI/180);ctx.transform(1,0,k,1,-k*y,0);
  }else if(angle){
   const k=Math.tan(angle*Math.PI/180);ctx.transform(1,0,k,1,-k*pivot[1],0);
  }
  ctx.drawImage(img,x,y,w,h);ctx.restore();
 }
 const fringe=seatedFringePlan(model,pose.fringe,excludedId);
 // Fill exposed original hair pixels BEFORE eye and mouth overlays.
 if(pose.fringeFill!==false)for(const p of fringe)if(p.under.id!==excludedId)ctx.drawImage(p.under.img,p.under.x,p.under.y,p.under.w,p.under.h);
 const continuous=model.schemaVersion>=9&&!pose.legacyLids;
 seatedDrawGaze(ctx,model,pose.gaze,excludedId,pose.lids,continuous);
 if(continuous)seatedDrawContinuousEyes(ctx,model,pose,excludedId);else seatedDrawLids(ctx,model,pose.lids,excludedId);
 seatedDrawMouth(ctx,model,pose.mouthShape,excludedId);
 // These pixels were moved out of the neutral partition, not copied.
 // Draw them exactly once, above gaze, lids and mouth in every pose.
 if(model.schemaVersion>=10)for(const id of [...YV_SEATED_FRINGE_IDS,...(model.schemaVersion>=11?YV_SEATED_REFINED_IDS:[]),...(model.schemaVersion>=13?YV_SEATED_JAW_HAIR_IDS:[])]){
  if(id===excludedId)continue;
  const l=model.layers.find(v=>v.id===id);
  const part=fringe.find(p=>p.hair.id===id);
  if(part)seatedDrawFringeSmooth(ctx,part);
  else if(l)ctx.drawImage(l.img,l.x,l.y,l.w,l.h);
 }
 ctx.restore();
}
// Debug-only movement of existing original pixels, anchored above y=265.
function seatedFringeOffset(amount,y){
 return Math.round(yvSeatClamp(amount,-1,1)*3*yvSeatClamp((y-265)/40,0,1));
}
function seatedDrawFringeTrial(ctx,model,amount,showUnderlay=true){
 const hair=model.layers.find(l=>l.id==="fringe_center_tip_visible"),under=model.layers.find(l=>l.id===YV_SEATED_FRINGE_UNDERLAY);
 const pose=seatedPose(0,"neutral",0,false,0,{},false);
 const moving=model.schemaVersion>=14&&hair&&under&&Array.from({length:hair.h},(_,i)=>seatedFringeOffset(amount,hair.y+i)).some(v=>v!==0);
 if(!moving){seatedDraw(ctx,model,pose,true);return false;}
 seatedDraw(ctx,model,pose,true,hair.id);
 if(showUnderlay)ctx.drawImage(under.img,under.x,under.y,under.w,under.h);
 // Integer row displacements preserve original colors, with a fixed root.
 for(let i=0;i<hair.h;i++)ctx.drawImage(hair.img,0,i,hair.w,1,hair.x+seatedFringeOffset(amount,hair.y+i),hair.y+i,hair.w,1);
 return true;
}
function seatedFringePartOffset(amount,y,spec){
 return Math.round(yvSeatClamp(amount,-1,1)*spec[4]*yvSeatClamp((y-spec[2])/spec[3],0,1));
}
function seatedDrawFringePartsTrial(ctx,model,amounts,showUnderlay=true){
 if(model.schemaVersion<15)return seatedDrawFringeTrial(ctx,model,amounts[1],showUnderlay);
 const pose=seatedPose(0,"neutral",0,false,0,{},false);
 const parts=YV_SEATED_FRINGE_SPECS.map((spec,i)=>{
  const hair=model.layers.find(l=>l.id===spec[0]),under=model.layers.find(l=>l.id===spec[1]);
  const amount=yvSeatClamp(amounts[i],-1,1);
  const moving=hair&&under&&Array.from({length:hair.h},(_,j)=>seatedFringePartOffset(amount,hair.y+j,spec)).some(v=>v!==0);
  return {spec,hair,under,amount,moving};
 });
 if(!parts.some(p=>p.moving)||parts.some(p=>!p.hair||!p.under)){seatedDraw(ctx,model,pose,true);return false;}
 const ids=parts.map(p=>p.spec[0]);
 seatedDraw(ctx,{...model,layers:model.layers.filter(l=>!ids.includes(l.id))},pose,true);
 if(showUnderlay)for(const p of parts)if(p.moving)ctx.drawImage(p.under.img,p.under.x,p.under.y,p.under.w,p.under.h);
 for(const p of parts){
  const h=p.hair;
  if(!p.moving){ctx.drawImage(h.img,h.x,h.y,h.w,h.h);continue;}
  for(let j=0;j<h.h;j++)ctx.drawImage(h.img,0,j,h.w,1,h.x+seatedFringePartOffset(p.amount,h.y+j,p.spec),h.y+j,h.w,1);
 }
 return true;
}
if(typeof module!=="undefined")module.exports={YV_SEATED_IDS,YV_SEATED_V2_IDS,YV_SEATED_NEW_IDS,YV_SEATED_V3_IDS,YV_SEATED_BODY_IDS,YV_SEATED_V4_IDS,YV_SEATED_HEAD_IDS,YV_SEATED_V5_IDS,YV_SEATED_FACE_RULES,YV_SEATED_V6_IDS,YV_SEATED_GAZE_IDS,YV_SEATED_V7_IDS,YV_SEATED_LID_IDS,YV_SEATED_V8_IDS,YV_SEATED_MOUTH_IDS,YV_SEATED_REFERENCE_IDS,YV_SEATED_V9_IDS,YV_SEATED_EYE_RIG_IDS,YV_SEATED_V10_IDS,YV_SEATED_FRINGE_IDS,YV_SEATED_V11_IDS,YV_SEATED_REFINED_IDS,YV_SEATED_V12_IDS,YV_SEATED_FOREHEAD_IDS,YV_SEATED_BROW_SAMPLE_IDS,YV_SEATED_V13_IDS,YV_SEATED_JAW_HAIR_IDS,YV_SEATED_FACE_BASE_IDS,YV_SEATED_BROW_PIGMENT_IDS,YV_SEATED_V14_IDS,YV_SEATED_FRINGE_UNDERLAY,YV_SEATED_V15_IDS,YV_SEATED_SIDE_UNDERLAYS,YV_SEATED_FRINGE_SPECS,YV_SEATED_BACKGROUND_SOURCE,seatedBackgroundHash,seatedCanCleanBackground,seatedBackgroundMask,YV_SEATED_BACKGROUND_V21_SOURCE,seatedBackgroundV21Mask,seatedCanCleanBackgroundV21,YV_SEATED_EDGE_SOURCE,seatedEdgeSignature,seatedCanRefineEdge,seatedEdgeFactors,seatedEdgeApplyPixels,seatedApplyEdgeRefinement,seatedClearBackgroundLayer,seatedApplyBackgroundCleanup,seatedFringePlan,seatedFringeStrips,seatedDrawFringeSmooth,seatedFringeIdle,seatedPhysicsStep,seatedFringePartOffset,seatedDrawFringePartsTrial,seatedFringeOffset,seatedDrawFringeTrial,seatedDebugGroup,seatedEyeKeyform,seatedEyeStrips,seatedDrawContinuousEyes,seatedMouthStage,seatedDrawMouth,YV_SEATED_BLINK_MS,seatedBlinkAmount,seatedLidStage,seatedDrawLids,seatedGazeOffset,seatedDrawGaze,seatedInside,seatedPartitionPixels,seatedLayerLabel,seatedValidate,seatedActive,seatedMesh,seatedPose,seatedDraw};
