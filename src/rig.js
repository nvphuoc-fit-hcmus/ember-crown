// Ember Crown — hoạt hình xương 2D (v4.0). Ảnh tĩnh → lưới → xương mềm (vùng ảnh hưởng + tâm xoay) → chuyển động.
// Cùng nguyên lý lưới biến dạng của công cụ 2D skeletal, nhưng runtime và dữ liệu xương tự viết, không dùng Spine của Esoteric.
// Phaser: vẽ lưới thẳng vào bộ gộp GPU (giữ tint/alpha/lật). DOM: một canvas WebGL dùng chung, chép ra canvas 2D.
(function () {
  const TAU = Math.PI * 2;
  // xương: c tâm vùng ảnh hưởng, R bán kính, p tâm xoay (tọa độ ảnh 0..1) · r [độ, tốc độ, pha] xoay nhịp · m [dx,dy,tốc độ,pha] đưa · a [độ,dx,dy] khi ra đòn · w: 1 = phần mềm (áo choàng, tóc) gợn thêm sóng
  const B = (c, R, p, o) => Object.assign({ c, R, p, r: null, m: null, a: null, w: 0 }, o);
  const cape = (c, R, p, d = 3, ph = 0) => B(c, R, p, { r: [d, 1.1, ph], w: 1, a: [d * 2.4, 0, 0] });
  const flame = (c, R, ph = 0) => B(c, R, c, { m: [0.004, 0.012, 3.1, ph], r: [5, 2.3, ph], w: 1.6, a: [0, 0.05, -0.02] });
  const DEF = {
    // anh hùng
    h_aldric: { br: 1, bones: [B([.26, .14], [.2, .2], [.24, .33], { r: [2.6, 1.3, .4], a: [22, .02, .02] }), cape([.26, .62], [.2, .24], [.48, .36], 3), B([.88, .48], [.2, .28], [.75, .4], { m: [.004, -.006, 1.3, .8], a: [-6, .05, -.02] }), cape([.62, .72], [.14, .16], [.6, .42], 2.2, 1.4), B([.66, .09], [.13, .1], [.66, .2], { r: [1.6, .8, .2] })] },
    h_sylra: { br: 1, bones: [cape([.22, .6], [.26, .26], [.46, .24], 3.6), B([.86, .3], [.18, .32], [.6, .22], { m: [.003, -.004, 1.3, 0], a: [0, -.03, 0] }), B([.46, .2], [.1, .08], [.52, .22], { a: [0, -.06, 0] }), cape([.36, .36], [.07, .2], [.42, .2], 3, .9), cape([.6, .68], [.16, .14], [.52, .48], 2, 2), B([.5, .11], [.12, .1], [.5, .2], { r: [1.4, .8, .5] })] },
    h_morwen: { br: 1, bones: [flame([.88, .16], [.16, .15]), B([.28, .3], [.12, .42], [.32, .4], { r: [1.8, .9, 0], a: [-10, 0, -.03] }), cape([.38, .24], [.2, .2], [.56, .1], 2.6, .6), cape([.44, .82], [.3, .22], [.6, .5], 2.4, 1.2), cape([.92, .84], [.18, .2], [.74, .5], 3, 2.1), cape([.82, .5], [.14, .16], [.76, .32], 3, .3), B([.66, .1], [.12, .1], [.66, .2], { r: [1.5, .8, 0] }), flame([.24, .08], [.08, .09], 1)] },
    h_maren: { br: 1.2, bones: [B([.38, .72], [.16, .2], [.36, .56], { r: [4.5, 1.2, 0] }), B([.6, .16], [.2, .2], [.6, .36], { r: [1.5, .7, .4] }), B([.92, .62], [.16, .14], [.8, .7], { r: [3, .9, 1], m: [0, -.006, .9, 0] }), cape([.6, .34], [.1, .14], [.6, .2], 1.6, .9)] },
    // trùm + quái thú (nhìn sang trái)
    e_gorthak: { br: 1.3, bones: [B([.12, .72], [.16, .2], [.4, .46], { r: [3, 1, 0], a: [30, -.03, -.06] }), cape([.84, .52], [.22, .36], [.66, .16], 3), B([.46, .14], [.18, .14], [.48, .26], { r: [2, .8, .5], a: [-6, -.02, 0] }), flame([.14, .7], [.14, .16], .6)] },
    e_dragon: { br: 1.2, bones: [B([.78, .28], [.3, .34], [.52, .5], { r: [7, 1.5, 0], a: [16, 0, -.03] }), B([.1, .38], [.12, .26], [.24, .5], { r: [-5, 1.5, .15], a: [-12, 0, -.02] }), B([.24, .2], [.2, .2], [.34, .42], { r: [4, .9, .8], a: [-14, -.09, .05] }), B([.9, .74], [.16, .2], [.72, .72], { r: [6, 1.1, 1.6], w: .6 }), flame([.17, .22], [.06, .07])] },
    x_treant: { br: 1.2, bones: [B([.1, .7], [.14, .24], [.24, .34], { r: [3, .8, 0], a: [26, -.03, -.03] }), B([.84, .72], [.2, .3], [.7, .32], { r: [-3, .8, .5], a: [-10, 0, 0] }), B([.38, .14], [.3, .18], [.4, .3], { r: [2.4, .7, .8], w: .5 }), B([.7, .24], [.18, .14], [.6, .3], { r: [2.6, .9, 1.6], w: .7 })] },
    x_scorpion: { br: .8, bones: [B([.68, .16], [.3, .26], [.86, .5], { r: [5, 1.2, 0], a: [-36, -.05, .03] }), B([.54, .14], [.12, .14], [.62, .06], { r: [7, 1.2, .6], a: [-24, 0, 0] }), B([.12, .56], [.16, .2], [.28, .46], { r: [6, 1.5, .4], a: [22, -.05, -.03] }), B([.4, .72], [.18, .16], [.56, .6], { r: [5, 1.3, 1.6], a: [18, -.08, -.02] }), B([.36, .34], [.12, .16], [.44, .46], { r: [3, .9, .2], a: [0, -.03, 0] })] },
    x_panther: { br: 1.1, bones: [B([.15, .27], [.19, .24], [.34, .36], { r: [2.6, 1, 0], a: [-14, -.08, .03] }), B([.93, .5], [.11, .24], [.84, .72], { r: [9, 1.4, .5], w: .6 }), B([.1, .86], [.15, .18], [.28, .55], { r: [1.6, 1, .3], a: [20, -.08, -.05] }), B([.44, .06], [.16, .1], [.44, .2], { r: [2, 1.2, 0], w: .8 })] },
    x_crab: { br: .8, bones: [B([.17, .22], [.22, .3], [.28, .62], { r: [4, 1.1, 0], a: [-28, -.07, .06] }), B([.55, .8], [.24, .2], [.72, .6], { r: [4, 1.2, .5], a: [14, -.07, -.03] }), B([.76, .2], [.22, .18], [.7, .42], { r: [2, 1.1, 1], w: .8 }), B([.93, .78], [.12, .24], [.8, .6], { r: [4, 1.5, .8] }), B([.12, .8], [.12, .2], [.3, .66], { r: [-4, 1.5, .2] })] },
    x_worm: { br: .8, bones: [B([.24, .2], [.3, .26], [.62, .62], { r: [5, .9, 0], a: [-20, -.1, .08] }), B([.6, .28], [.22, .24], [.74, .8], { r: [3, .9, .3], a: [-8, -.04, .02] }), flame([.24, .6], [.14, .2], .6), flame([.5, .95], [.4, .08], 1.4)] },
    x_fox: { br: 1, bones: [B([.74, .4], [.32, .44], [.48, .68], { r: [5, 1.1, 0], a: [8, 0, 0], w: 1.1 }), B([.2, .3], [.2, .2], [.3, .46], { r: [2.6, .9, .4], a: [-14, -.06, .04] }), flame([.05, .62], [.08, .15]), flame([.07, .28], [.08, .12], 1), flame([.33, .1], [.07, .08], 2), flame([.68, .08], [.1, .1], .5), B([.08, .92], [.1, .16], [.2, .6], { a: [18, -.06, -.04] })] },
    x_mammoth: { br: 1.3, bones: [B([.24, .4], [.3, .36], [.48, .28], { r: [2.2, .8, 0], a: [-16, -.06, -.04] }), B([.26, .88], [.13, .16], [.34, .58], { r: [7, 1, .5], a: [20, -.04, -.04], w: .7 }), B([.55, .2], [.08, .11], [.5, .14], { r: [7, 1.4, 0] }), B([.78, .36], [.14, .24], [.72, .16], { r: [2, .9, .8], w: .7 })] },
    x_stag: { br: 1, bones: [B([.46, .17], [.56, .24], [.34, .42], { r: [2.2, .8, 0], a: [-16, -.06, .06] }), B([.93, .58], [.12, .12], [.8, .54], { r: [8, 1.3, .6] }), B([.56, .44], [.16, .12], [.5, .54], { r: [2, 1.1, 1], w: .7 }), B([.2, .92], [.2, .12], [.3, .6], { a: [10, -.06, -.05] })] },
    x_toad: { br: 1.8, bones: [B([.26, .44], [.24, .2], [.3, .4], { m: [-.006, .008, 1.7, 0], r: [2, 1.7, 0], a: [0, -.05, .02] }), B([.3, .2], [.34, .24], [.56, .5], { r: [2, .85, 0], a: [-10, -.07, .03] }), B([.12, .88], [.16, .16], [.22, .6], { r: [1.4, .9, .4], a: [18, -.07, -.05] }), B([.3, .72], [.22, .18], [.34, .7], { m: [-.004, .006, 1.7, .4] })] },
    x_phoenix: { br: .9, bones: [B([.8, .28], [.28, .38], [.5, .42], { r: [9, 1.9, 0], a: [18, 0, -.05] }), B([.14, .26], [.2, .34], [.36, .42], { r: [-9, 1.9, .1], a: [-18, 0, -.05] }), B([.62, .84], [.4, .28], [.48, .54], { r: [5, 1.1, .7], w: 1.1 }), B([.4, .2], [.1, .12], [.42, .34], { r: [3, .9, .8], a: [-14, -.05, .05] })] },
    x_griffin: { br: 1, bones: [B([.76, .32], [.26, .34], [.5, .4], { r: [8, 2.1, 0], a: [18, 0, -.04] }), B([.13, .26], [.16, .26], [.3, .4], { r: [-8, 2.1, .1], a: [-18, 0, -.04] }), B([.32, .24], [.14, .14], [.42, .38], { r: [4, .9, .8], a: [-14, -.05, .03] }), B([.18, .54], [.16, .16], [.36, .48], { r: [5, 1.3, 1], a: [-28, -.07, .02], w: .5 }), B([.92, .72], [.12, .18], [.76, .84], { r: [9, 1.3, 1.4], w: .7 })] },
    x_golem: { br: 1.4, bones: [B([.1, .54], [.14, .2], [.22, .26], { r: [4, .7, 0], a: [26, -.03, -.03] }), B([.86, .5], [.18, .26], [.74, .2], { r: [-4, .7, .6], a: [-12, 0, 0] }), B([.42, .18], [.22, .16], [.44, .36], { r: [2.4, .8, .3], a: [-6, -.02, .02] }), flame([.37, .37], [.1, .1])] },
    x_hydra: { br: 1, bones: [B([.4, .16], [.18, .2], [.4, .48], { r: [5, 1, 0], a: [-14, -.05, .06] }), B([.14, .26], [.16, .14], [.34, .5], { r: [6, 1.25, 1.1], a: [-18, -.07, .03] }), B([.12, .5], [.16, .14], [.32, .58], { r: [6, 1.4, 2.2], a: [-14, -.09, 0] }), B([.62, .26], [.14, .14], [.5, .5], { r: [-5, 1.15, .5], a: [-10, -.04, .04] }), B([.6, .46], [.12, .12], [.5, .56], { r: [-5, 1.3, 1.7], a: [-10, -.05, .02] }), B([.86, .46], [.16, .22], [.86, .74], { r: [5, 1, 2.6], w: .5 })] },
    x_frost: { br: 1.3, bones: [B([.2, .2], [.26, .26], [.4, .46], { r: [4, .8, 0], a: [-56, -.05, .1] }), cape([.86, .56], [.18, .34], [.7, .2], 3, .7), B([.6, .12], [.16, .13], [.6, .24], { r: [2, .8, .4], a: [-6, -.02, .02] }), cape([.56, .66], [.12, .14], [.56, .5], 2, 1)] },
    // quân ta (nhìn sang phải)
    u_infantry: { bones: [B([.42, .36], [.26, .1], [.28, .38], { r: [2.4, 1.4, 0], a: [-34, .12, -.02] }), B([.86, .36], [.14, .22], [.7, .34], { m: [.004, -.005, 1.4, .4], a: [0, .06, 0] }), B([.56, .1], [.12, .1], [.56, .2], { r: [2, .9, 0] }), cape([.4, .58], [.18, .12], [.44, .44], 2)] },
    u_archer: { bones: [B([.82, .3], [.12, .34], [.6, .2], { m: [.002, -.004, 1.4, 0], a: [0, -.03, 0] }), B([.44, .16], [.14, .08], [.5, .18], { a: [0, -.045, 0] }), cape([.44, .6], [.1, .16], [.44, .42], 2.6), B([.48, .09], [.12, .1], [.48, .18], { r: [2, .9, 0] })] },
    u_cavalry: { gait: 1, bones: [B([.7, .42], [.34, .1], [.44, .28], { r: [1.8, 2.2, 0], a: [4, .1, 0] }), B([.74, .24], [.14, .2], [.6, .44], { r: [4, 2.2, .4], a: [8, .02, 0] }), B([.1, .5], [.12, .18], [.2, .42], { r: [7, 2.2, 1], w: .6 }), cape([.28, .6], [.16, .14], [.36, .4], 3, 1), B([.78, .82], [.14, .2], [.62, .6], { r: [6, 2.2, .6] }), B([.2, .84], [.16, .2], [.3, .62], { r: [-6, 2.2, .6] })] },
    u_mage: { bones: [flame([.86, .17], [.16, .16]), cape([.22, .72], [.24, .22], [.4, .36], 3.4), B([.66, .24], [.16, .12], [.48, .24], { r: [2, 1.1, 0], a: [-10, .07, 0] }), B([.46, .1], [.11, .1], [.46, .2], { r: [2, .9, 0] })] },
    e_orc: { bones: [B([.16, .28], [.22, .26], [.38, .42], { r: [3, 1.1, 0], a: [-50, -.05, .08] }), B([.44, .13], [.12, .12], [.48, .24], { r: [2.4, .9, 0], a: [0, -.03, .01] }), cape([.68, .66], [.14, .18], [.66, .46], 2.6)] },
    e_skeleton: { bones: [B([.2, .3], [.12, .32], [.4, .24], { m: [-.002, -.004, 1.3, 0], a: [0, .03, 0] }), cape([.7, .56], [.18, .22], [.6, .3], 3.4), B([.52, .12], [.12, .1], [.52, .22], { r: [3, 1, 0] }), B([.66, .2], [.12, .08], [.6, .2], { a: [0, .08, 0] })] },
    e_wolf: { gait: 1, bones: [B([.16, .5], [.18, .22], [.34, .46], { r: [4, 2, 0], a: [-16, -.07, .02] }), B([.46, .14], [.14, .16], [.48, .34], { r: [2, 2, .5] }), B([.88, .58], [.14, .14], [.74, .56], { r: [8, 2, 1], w: .7 }), B([.16, .84], [.16, .14], [.32, .66], { r: [-6, 2, .4] }), B([.72, .86], [.18, .14], [.6, .66], { r: [6, 2, .4] }), cape([.68, .34], [.12, .12], [.56, .24], 4)] },
    e_shaman: { bones: [flame([.18, .42], [.18, .28]), B([.86, .28], [.12, .36], [.8, .5], { r: [2, 1, 0], a: [-8, 0, -.05] }), B([.42, .16], [.16, .14], [.44, .28], { r: [2.4, .9, 0] }), cape([.52, .8], [.3, .2], [.5, .5], 2.6)] },
  };
  const like = (a, b, o) => { DEF[a] = Object.assign({}, DEF[b], o); };
  DEF.u_infantry2 = { bones: [B([.6, .66], [.4, .2], [.16, .46], { r: [1.6, 1.3, 0], a: [-14, .05, -.02] }), B([.86, .42], [.16, .24], [.7, .34], { m: [.004, -.004, 1.3, .5], a: [0, .05, 0] }), cape([.46, .62], [.16, .16], [.48, .4], 1.8), B([.52, .07], [.14, .08], [.52, .16], { r: [1.8, .9, 0] })] };
  DEF.u_infantry3 = { bones: [B([.6, .7], [.34, .2], [.22, .5], { r: [1.6, 1.3, 0], a: [-14, .05, -.02] }), B([.84, .42], [.18, .3], [.7, .34], { m: [.004, -.004, 1.3, .5], a: [0, .05, 0] }), cape([.12, .72], [.14, .2], [.3, .42], 3), B([.54, .1], [.14, .1], [.54, .2], { r: [1.8, .9, 0] })] };
  DEF.u_infantry4 = { bones: [B([.54, .66], [.28, .2], [.3, .44], { r: [2, 1.4, 0], a: [-16, .05, -.02], w: .4 }), B([.88, .42], [.14, .26], [.74, .34], { m: [.004, -.004, 1.3, .5], a: [0, .05, 0] }), cape([.18, .56], [.22, .28], [.44, .22], 4), B([.7, .1], [.12, .1], [.7, .2], { r: [2, .9, 0] })] };
  DEF.u_archer2 = { bones: [B([.84, .32], [.12, .34], [.62, .24], { m: [.002, -.004, 1.4, 0], a: [0, -.03, 0] }), B([.4, .26], [.14, .08], [.5, .26], { a: [0, -.045, 0] }), cape([.14, .56], [.18, .24], [.38, .28], 4), cape([.56, .66], [.12, .14], [.54, .5], 2.4, 1), B([.48, .16], [.12, .1], [.48, .24], { r: [2, .9, 0] })] };
  DEF.u_archer3 = { bones: [B([.82, .28], [.12, .32], [.6, .22], { m: [.002, -.004, 1.4, 0], a: [0, -.03, 0] }), B([.38, .22], [.14, .08], [.5, .22], { a: [0, -.045, 0] }), cape([.18, .56], [.2, .26], [.42, .26], 4), cape([.54, .72], [.14, .14], [.5, .5], 2.4, 1), B([.48, .15], [.1, .08], [.48, .22], { r: [2, .9, 0] })] };
  DEF.u_archer4 = { bones: [B([.7, .3], [.12, .32], [.5, .22], { m: [.002, -.004, 1.4, 0], a: [0, -.03, 0] }), B([.32, .2], [.14, .08], [.42, .22], { a: [0, -.045, 0] }), cape([.14, .68], [.2, .28], [.36, .34], 5), cape([.42, .7], [.14, .18], [.42, .44], 3, 1), flame([.36, .06], [.12, .08], .7), B([.42, .13], [.1, .09], [.42, .2], { r: [2, .9, 0] })] };
  DEF.u_cavalry2 = { gait: 1, bones: [B([.72, .22], [.3, .22], [.36, .36], { r: [1.8, 1.9, 0], a: [8, .05, .02] }), B([.7, .34], [.12, .16], [.56, .5], { r: [4, 1.9, .4], a: [6, .02, 0] }), B([.1, .66], [.12, .2], [.2, .52], { r: [6, 1.9, 1], w: .7 }), cape([.2, .4], [.12, .12], [.34, .3], 4), B([.32, .15], [.14, .1], [.4, .2], { r: [5, 1.9, .3], w: .8 }), B([.66, .86], [.14, .16], [.58, .66], { r: [5, 1.9, .6] })] };
  DEF.u_cavalry3 = { gait: 1, bones: [B([.72, .2], [.3, .14], [.4, .32], { r: [1.8, 1.9, 0], a: [12, .06, .03] }), B([.7, .36], [.12, .18], [.56, .52], { r: [4, 1.9, .4], a: [6, .02, 0] }), B([.08, .64], [.1, .2], [.2, .52], { r: [6, 1.9, 1], w: .7 }), B([.3, .1], [.12, .1], [.42, .12], { r: [6, 1.9, .3], w: .8 }), B([.7, .84], [.14, .16], [.6, .66], { r: [5, 1.9, .6] })] };
  DEF.u_cavalry4 = { gait: 1, bones: [B([.86, .36], [.16, .2], [.68, .5], { r: [5, 1.9, .3], a: [10, .05, .02] }), cape([.34, .12], [.26, .14], [.54, .2], 5), B([.08, .7], [.14, .24], [.24, .62], { r: [7, 1.9, 1], w: .7 }), B([.78, .1], [.22, .12], [.58, .24], { r: [2, 1.9, 0], a: [12, .04, .03] }), B([.8, .84], [.14, .16], [.68, .66], { r: [6, 1.9, .6] }), B([.22, .86], [.14, .14], [.32, .66], { r: [-6, 1.9, .6] })] };
  DEF.u_mage2 = { bones: [flame([.8, .2], [.18, .16]), B([.18, .3], [.12, .5], [.18, .4], { r: [1.4, 1, 0], a: [-8, 0, -.04] }), cape([.72, .7], [.18, .2], [.54, .42], 3.4), cape([.26, .8], [.16, .16], [.4, .5], 3, 1), B([.44, .11], [.12, .1], [.44, .2], { r: [2, .9, 0] })] };
  DEF.u_mage3 = { bones: [B([.17, .3], [.14, .5], [.2, .42], { r: [1.4, 1, 0], a: [-8, 0, -.04] }), flame([.84, .28], [.12, .1]), flame([.17, .13], [.14, .12], 1), cape([.3, .84], [.26, .18], [.46, .5], 2.4), cape([.76, .84], [.2, .18], [.6, .5], 2.4, 1.6), B([.5, .12], [.12, .1], [.5, .2], { r: [1.8, .9, 0] })] };
  DEF.u_mage4 = { bones: [flame([.8, .22], [.18, .24]), B([.18, .34], [.12, .46], [.18, .38], { r: [1.4, 1, 0], a: [-8, 0, -.04] }), cape([.6, .8], [.3, .2], [.46, .48], 2.8), flame([.13, .1], [.09, .1], 1), B([.46, .16], [.12, .1], [.46, .24], { r: [1.8, .9, 0] })] };
  const AUTO = { bones: [] };

  const cache = new Map();
  // trọng số xương cho từng đỉnh lưới (tính một lần cho mỗi ảnh + độ mịn)
  function grid(key, asp, nx, ny) {
    const id = key + '|' + nx + 'x' + ny; let g = cache.get(id); if (g) return g;
    const d = DEF[key] || AUTO, n = (nx + 1) * (ny + 1), bones = d.bones, W = bones.map(() => new Float32Array(n)), X = new Float32Array(n), Y = new Float32Array(n);
    for (let j = 0, i = 0; j <= ny; j++) for (let k = 0; k <= nx; k++, i++) {
      const u = k / nx, v = j / ny; X[i] = u * asp; Y[i] = v;
      bones.forEach((b, q) => { const dx = (u - b.c[0]) / b.R[0], dy = (v - b.c[1]) / b.R[1], s = 1 - (dx * dx + dy * dy) / 2.4; W[q][i] = s <= 0 ? 0 : s * s * (3 - 2 * s) * Math.min(1, (1 - v) / 0.08 + (d.gait ? 1 : 0)); });   // chân đứng yên trên đất
    }
    g = { d, n, nx, ny, W, X, Y, asp, ox: new Float32Array(n), oy: new Float32Array(n), C: new Float32Array(bones.length * 6) }; cache.set(id, g); return g;
  }
  // nhịp ra đòn 0..1: lấy đà ngược rồi vung mạnh, thu về
  const strike = x => x <= 0 || x >= 1 ? 0 : x < .28 ? -.28 * Math.sin(x / .28 * Math.PI / 2) : x < .46 ? -.28 + 1.28 * (1 - Math.pow(1 - (x - .28) / .18, 3)) : 1 - Math.pow((x - .46) / .54, 1.4);
  // tính vị trí đỉnh (đơn vị: chiều cao ảnh = 1). st: {t giây, atk 0..1|-1, hit 0..1|-1, k cường độ, walk}
  function pose(g, st) {
    const { d, n, X, Y, W, ox, oy, C, asp } = g, t = st.t, K = st.k == null ? 1 : st.k, br = (d.br || 1) * K, A = st.atk > 0 ? strike(st.atk) : 0, H = st.hit > 0 && st.hit < 1 ? Math.sin(st.hit * Math.PI) * Math.exp(-st.hit * 1.5) : 0;
    const bs = Math.sin(t * 1.9), sway = Math.sin(t * .95) * .006 * br, bx = .5 * asp, gait = d.gait ? Math.sin(t * 4.2) : 0, B_ = d.bones;
    for (let q = 0; q < B_.length; q++) {
      const b = B_[q]; let a = 0, mx = 0, my = 0;
      if (b.r) a += b.r[0] * K * (Math.sin(t * b.r[1] * 2 + b.r[2]) + .3 * Math.sin(t * b.r[1] * 3.3 + b.r[2] * 2)); if (b.m) { const s = Math.sin(t * b.m[2] * 2 + b.m[3]); mx += b.m[0] * s * K; my += b.m[1] * s * K; }
      if (A && b.a) { a += Math.max(-20, Math.min(20, b.a[0] * .5)) * A; mx += b.a[1] * A; my += b.a[2] * A; }
      a *= Math.PI / 180; C[q * 6] = Math.cos(a) - 1; C[q * 6 + 1] = Math.sin(a); C[q * 6 + 2] = b.p[0] * asp; C[q * 6 + 3] = b.p[1]; C[q * 6 + 4] = mx; C[q * 6 + 5] = my;
    }
    for (let i = 0; i < n; i++) {
      const x = X[i], y = Y[i], up = 1 - y; let dx = sway * up * up * 2 - H * .1 * up, dy = -bs * .0095 * br * up + gait * .012 * up; dx += (x - bx) * bs * .008 * br * Math.max(0, 1 - Math.abs(y - .38) * 3);
      if (A) { dx += A * .05 * up * (st.dir || 1); dy += Math.max(0, A) * .02 * up; }
      for (let q = 0; q < B_.length; q++) {
        const w = W[q][i]; if (w < .004) continue; const o = q * 6, px = x - C[o + 2], py = y - C[o + 3], c = C[o], s = C[o + 1];
        dx += w * (px * c - py * s + C[o + 4]); dy += w * (px * s + py * c + C[o + 5]);
        const wv = B_[q].w; if (wv) { const f = w * wv * .0055 * K; dx += Math.sin(t * 3.4 + y * 13 + q) * f; dy += Math.cos(t * 2.9 + x * 11 + q) * f * .7; }
      }
      ox[i] = x + dx; oy[i] = y + dy;
    }
  }

  // ---------- Phaser ----------
  const Rig = window.Rig = {
    DEF, has: k => !!DEF[k], on: true, count: 0,
    install() {
      if (!window.Phaser || Rig._inst) return; Rig._inst = true; const IP = Phaser.GameObjects.Image.prototype, base = IP.renderWebGL;
      IP.renderWebGL = function (r, src, cam, pm) { if (src._rig && Rig.on && !src.isCropped) draw(this, src, cam, pm); else base.call(this, r, src, cam, pm); };
    },
    // gắn xương vào một Image; opts: {q: độ mịn lưới, k: cường độ, dir: hướng lao khi đánh}
    attach(sp, key, o = {}) { if (!Rig._inst || !DEF[key]) return sp; const f = sp.frame, big = o.q || 10, asp = f.cutWidth / f.cutHeight; sp._rig = { g: grid(key, asp, Math.max(4, Math.round(big * Math.min(1.2, asp))), big), ph: o.ph != null ? o.ph : Math.random() * 9, k: o.k == null ? 1 : o.k, dir: DEF[key].dir || (/^(x_|e_)/.test(key) ? -1 : 1), t0: 0, a0: -1, ad: 500, h0: -1, sp: o.sp || 1 }; return sp; },
    attack(sp, ms = 480) { if (sp && sp._rig && sp.scene) { sp._rig.a0 = sp.scene.time.now; sp._rig.ad = ms; } return false; },
    hit(sp) { if (sp && sp._rig && sp.scene) sp._rig.h0 = sp.scene.time.now; },
  };
  const S = { t: 0, atk: -1, hit: -1, k: 1, dir: 1 }; let VX = new Float32Array(1024), VY = new Float32Array(1024);
  function draw(pl_, go, camera, parent) {
    camera.addToRenderList(go); const P = go.pipeline, fr = go.frame, rg = go._rig, g = rg.g, now = go.scene.time.now; P.manager.set(P, go);
    const cm = P._tempMatrix1, sm = P._tempMatrix2, m = P._tempMatrix3, fw = fr.cutWidth, fh = fr.cutHeight; let x0 = -go.displayOriginX + fr.x; const y0 = -go.displayOriginY + fr.y, fx = go.flipX ? -1 : 1; if (go.flipX) x0 += -fr.realWidth + go.displayOriginX * 2;
    const gx = go.x, gy = go.y; sm.applyITRS(gx, gy, go.rotation, go.scaleX * fx, go.scaleY * (go.flipY ? -1 : 1)); cm.copyFrom(camera.matrix);
    if (parent) { cm.multiplyWithOffset(parent, -camera.scrollX * go.scrollFactorX, -camera.scrollY * go.scrollFactorY); sm.e = gx; sm.f = gy; } else { sm.e -= camera.scrollX * go.scrollFactorX; sm.f -= camera.scrollY * go.scrollFactorY; }
    cm.multiply(sm, m);
    // ngoài màn hình thì bỏ qua
    const M = m.matrix, cxs = M[0] * (x0 + fw / 2) + M[2] * (y0 + fh / 2) + M[4], cys = M[1] * (x0 + fw / 2) + M[3] * (y0 + fh / 2) + M[5], rad = Math.max(fw, fh) * Math.max(Math.abs(M[0]) + Math.abs(M[1]), Math.abs(M[3]) + Math.abs(M[2]));
    if (cxs + rad < 0 || cys + rad < 0 || cxs - rad > P.renderer.width || cys - rad > P.renderer.height) return;
    S.t = now / 1000 * rg.sp + rg.ph; S.k = rg.k; S.dir = rg.dir; S.atk = rg.a0 >= 0 ? (now - rg.a0) / rg.ad : -1; S.hit = rg.h0 >= 0 ? (now - rg.h0) / 360 : -1; if (S.atk >= 1) rg.a0 = -1; if (S.hit >= 1) rg.h0 = -1; pose(g, S); Rig.count++;
    const n = g.n, nx = g.nx, ny = g.ny, OX = g.ox, OY = g.oy, k = fh; if (VX.length < n) { VX = new Float32Array(n); VY = new Float32Array(n); }
    for (let i = 0; i < n; i++) { const lx = x0 + OX[i] * k, ly = y0 + OY[i] * k; VX[i] = M[0] * lx + M[2] * ly + M[4]; VY[i] = M[1] * lx + M[3] * ly + M[5]; }
    const tint = Phaser.Renderer.WebGL.Utils.getTintAppendFloatAlpha(go.tintTopLeft, camera.alpha * go._alphaTL), tex = fr.glTexture, U = fr.u1 - fr.u0, V = fr.v1 - fr.v0;
    if (P.shouldFlush(6)) P.flush(); let unit = P.setGameObject(go, fr); P.manager.preBatch(go);
    for (let j = 0, i = 0; j < ny; j++, i++) for (let q = 0; q < nx; q++, i++) { const a = i, b = i + nx + 1; if (P.batchQuad(go, VX[a], VY[a], VX[b], VY[b], VX[b + 1], VY[b + 1], VX[a + 1], VY[a + 1], fr.u0 + U * q / nx, fr.v0 + V * j / ny, fr.u0 + U * (q + 1) / nx, fr.v0 + V * (j + 1) / ny, tint, tint, tint, tint, go.tintFill, tex, unit)) unit = P.setGameObject(go, fr); }
    P.manager.postBatch(go);
  }

  // ---------- DOM: <canvas data-rig="h_aldric"> tự chạy trong bảng, cửa hàng, băng lễ ----------
  let GL = null; const TEX = new Map(), LIVE = new Set();
  function gl() {
    if (GL !== null) return GL; const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true }); if (!x) return (GL = false);
    const sh = (t, s) => { const o = x.createShader(t); x.shaderSource(o, s); x.compileShader(o); return o; }, p = x.createProgram();
    x.attachShader(p, sh(x.VERTEX_SHADER, 'attribute vec2 p;attribute vec2 u;varying vec2 v;void main(){v=u;gl_Position=vec4(p,0.,1.);}')); x.attachShader(p, sh(x.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,v);}')); x.linkProgram(p); x.useProgram(p);
    const pb = x.createBuffer(), ub = x.createBuffer(), ib = x.createBuffer(); x.enable(x.BLEND); x.blendFunc(x.ONE, x.ONE_MINUS_SRC_ALPHA); x.pixelStorei(x.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); c.addEventListener('webglcontextlost', e => { e.preventDefault(); GL = null; TEX.clear(); });
    return (GL = { c, x, pb, ub, ib, ap: x.getAttribLocation(p, 'p'), au: x.getAttribLocation(p, 'u') });
  }
  function tex(key) {
    const t = TEX.get(key); if (t) return t.ok ? t : null; const o = { ok: false }; TEX.set(key, o); const im = new Image();
    im.onload = () => { const g = gl(); if (!g) return; const p2 = v => Math.min(1024, Math.pow(2, Math.ceil(Math.log2(v)))), c = document.createElement('canvas'); c.width = p2(im.width); c.height = p2(im.height); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const x = g.x; o.t = x.createTexture(); x.bindTexture(x.TEXTURE_2D, o.t); x.texImage2D(x.TEXTURE_2D, 0, x.RGBA, x.RGBA, x.UNSIGNED_BYTE, c); x.generateMipmap(x.TEXTURE_2D); x.texParameteri(x.TEXTURE_2D, x.TEXTURE_MIN_FILTER, x.LINEAR_MIPMAP_LINEAR); x.texParameteri(x.TEXTURE_2D, x.TEXTURE_WRAP_S, x.CLAMP_TO_EDGE); x.texParameteri(x.TEXTURE_2D, x.TEXTURE_WRAP_T, x.CLAMP_TO_EDGE); o.asp = im.width / im.height; o.im = im; o.ok = true; };
    im.src = `assets/img/${key}.webp`; return null;
  }
  const D2 = { t: 0, atk: -1, hit: -1, k: 1, dir: 1 }, PAD = .18;
  function paint(cv, now) {
    const key = cv.dataset.rig, T = tex(key), g = gl(); if (!T || !g) return; const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const asp = T.asp, sc = Math.min(w / (asp * (1 + PAD)), h / (1 + PAD)), rw = Math.min(1024, Math.ceil(sc * asp * (1 + PAD))), rh = Math.min(1024, Math.ceil(sc * (1 + PAD))), x = g.x, G_ = grid(key, asp, 12, 14);
    if (g.c.width < rw || g.c.height < rh) { g.c.width = Math.max(g.c.width, rw); g.c.height = Math.max(g.c.height, rh); }
    const st = cv._rs = cv._rs || { ph: Math.random() * 5, a0: -1 }; D2.t = now / 1000 + st.ph; D2.dir = /^(x_|e_)/.test(key) ? -1 : 1; const at = +cv.dataset.atk || 0; if (at && st.a0 < 0 && (st.nx = st.nx || now + at * (0.4 + Math.random() * .6)) < now) { st.a0 = now; st.nx = 0; } D2.atk = st.a0 >= 0 ? (now - st.a0) / 720 : -1; if (D2.atk >= 1) st.a0 = -1; if (cv._fix) { D2.t = cv._fix[0]; D2.atk = cv._fix[1]; } pose(G_, D2);
    const n = G_.n, V = new Float32Array(n * 2), U = new Float32Array(n * 2), W = g.c.width, H = g.c.height, k = rh / (1 + PAD), px = (rw - asp * k) / 2, py = (rh - k) * .85;
    for (let i = 0; i < n; i++) { V[i * 2] = (px + G_.ox[i] * k) / W * 2 - 1; V[i * 2 + 1] = 1 - (py + G_.oy[i] * k) / H * 2; U[i * 2] = G_.X[i] / asp; U[i * 2 + 1] = G_.Y[i]; }
    if (!G_.idx) { const I = []; for (let j = 0; j < G_.ny; j++) for (let q = 0; q < G_.nx; q++) { const a = j * (G_.nx + 1) + q, b = a + G_.nx + 1; I.push(a, b, b + 1, a, b + 1, a + 1); } G_.idx = new Uint16Array(I); }
    x.viewport(0, 0, W, H); x.clearColor(0, 0, 0, 0); x.clear(x.COLOR_BUFFER_BIT); x.bindTexture(x.TEXTURE_2D, T.t);
    x.bindBuffer(x.ARRAY_BUFFER, g.pb); x.bufferData(x.ARRAY_BUFFER, V, x.DYNAMIC_DRAW); x.enableVertexAttribArray(g.ap); x.vertexAttribPointer(g.ap, 2, x.FLOAT, false, 0, 0); x.bindBuffer(x.ARRAY_BUFFER, g.ub); x.bufferData(x.ARRAY_BUFFER, U, x.DYNAMIC_DRAW); x.enableVertexAttribArray(g.au); x.vertexAttribPointer(g.au, 2, x.FLOAT, false, 0, 0); x.bindBuffer(x.ELEMENT_ARRAY_BUFFER, g.ib); x.bufferData(x.ELEMENT_ARRAY_BUFFER, G_.idx, x.DYNAMIC_DRAW); x.drawElements(x.TRIANGLES, G_.idx.length, x.UNSIGNED_SHORT, 0);
    const c2 = cv.getContext('2d'); c2.clearRect(0, 0, w, h); c2.drawImage(g.c, 0, 0, rw, rh, (w - rw) / 2, h - rh, rw, rh); cv._ok = 1;
  }
  let LOW = false; try { LOW = localStorage.getItem('ec_gfx') === 'low'; } catch (e) { } if (LOW) Rig.on = false;   // chế độ Tiết kiệm: nhân vật đứng yên, chỉ vẽ một lần
  const calm = () => LOW || window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = 0; function loop(now) {
    requestAnimationFrame(loop); if (now - last < 31) return; last = now; if (document.hidden) return;
    const list = document.querySelectorAll('canvas[data-rig]'); if (!list.length) return; let n = 0;
    for (const cv of list) { if (cv._ok && calm()) continue; const r = cv.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || !r.width) continue; if (++n > 8 && cv._ok) continue; try { paint(cv, now); } catch (e) { console.warn('rig', e); cv.removeAttribute('data-rig'); } }
  }
  if (typeof document !== 'undefined') { Rig.install(); requestAnimationFrame(loop); }
  // thẻ ảnh động: có WebGL thì canvas, không thì ảnh tĩnh
  Rig.html = (key, cls = '', atk = 0) => DEF[key] && gl() ? `<canvas class="rigc ${cls}" data-rig="${key}"${atk ? ` data-atk="${atk}"` : ''}></canvas>` : `<img class="${cls}" src="assets/img/${key}.webp">`;
  Rig.pose = pose; Rig.grid = grid; Rig.paint = paint;
})();
