import{c as x}from"./createLucideIcon-Bb3WcR5B.js";import{_ as f,o as b,h,b as a,w as u,a as t,d as g,i as _,t as n,e as y,T as w,H as z,x as k}from"./index-CLgrpsJf.js";import{X as $}from"./x-B-pjJrBB.js";/**
 * @license lucide-vue-next v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ot=x("ClockIcon",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["polyline",{points:"12 6 12 12 16 14",key:"68esgv"}]]);/**
 * @license lucide-vue-next v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const D=x("PrinterIcon",[["path",{d:"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2",key:"143wyd"}],["path",{d:"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6",key:"1itne7"}],["rect",{x:"6",y:"14",width:"12",height:"8",rx:"1",key:"1ue0tg"}]]),j={class:"bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"},C={class:"flex items-center justify-between p-6 border-b sticky top-0 bg-white z-10"},N={class:"flex items-center gap-2"},B={class:"p-4",style:{background:"white","font-family":"Arial, sans-serif","max-height":"calc(90vh - 200px)","overflow-y":"auto"}},H={style:{"max-width":"600px",margin:"0 auto",border:"1px solid #000",padding:"10px"}},L={style:{border:"1px solid #000",padding:"12px 8px","margin-bottom":"5px","text-align":"center","font-size":"14px","font-weight":"bold"}},S={style:{border:"1px solid #000",padding:"8px","margin-bottom":"5px","font-size":"12px"}},T={style:{"margin-bottom":"8px","font-size":"11px","min-height":"20px"}},V={style:{"margin-bottom":"8px","font-size":"11px"}},P={style:{"font-size":"10px"}},O={style:{border:"1px solid #000","margin-bottom":"5px",padding:"8px","font-size":"12px"}},I={style:{"margin-bottom":"8px","font-size":"13px","font-weight":"bold"}},K={style:{"font-size":"12px","font-weight":"bold"}},M={style:{border:"1px solid #000",padding:"8px","margin-bottom":"5px","font-size":"11px","min-height":"80px"}},G={style:{border:"1px solid #000","margin-bottom":"5px",padding:"8px"}},q={style:{display:"flex","margin-bottom":"4px","font-size":"11px"}},A={style:{display:"flex","margin-bottom":"4px","font-size":"11px"}},E={style:{display:"flex","margin-bottom":"4px","font-size":"11px"}},J={style:{display:"flex","font-size":"11px"}},X={style:{display:"grid","grid-template-columns":"1fr 1fr 1fr",gap:"5px"}},F={style:{border:"1px solid #000",padding:"8px",display:"flex","flex-direction":"column","justify-content":"center","align-items":"center","text-align":"center"}},U={style:{"font-size":"14px","font-weight":"bold"}},W={style:{border:"1px solid #000",padding:"8px",display:"flex","flex-direction":"column","justify-content":"center","align-items":"center","text-align":"center"}},Y={style:{"font-size":"14px","font-weight":"bold"}},Q={style:{border:"1px solid #000",padding:"8px",display:"flex","flex-direction":"column","justify-content":"center","align-items":"center","text-align":"center"}},R={style:{"font-size":"11px","font-weight":"bold"}},Z={__name:"PrintDonHangDialog",props:{donHang:{type:Object,required:!0}},emits:["close"],setup(v,{emit:c}){const r=v,p=c;function d(e){return!e||e==="---"?"---":e.replace(/^(\d{3,4})\d{3}(\d{3})$/,"$1***$2")}function s(e){if(!e||e==="---")return"---";const i=e.split(",");return i.length>0&&(i[0]="***"),i.join(",")}function m(){const e=r.donHang,i=`
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>In Đơn Hàng - ${e.ma_van_don}</title>
  <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"><\/script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }

    body {
      font-family: Arial, sans-serif;
      background: white;
      color: #333;
      padding: 10mm;
      line-height: 1.4;
    }

    .label {
      width: 210mm;
      margin: 0 auto;
      background: white;
      border: 1px solid #000;
      display: flex;
      flex-direction: column;
      padding: 10mm;
    }

    .header {
      border: 1px solid #000;
      padding: 8px;
      margin-bottom: 5px;
      font-size: 18px;
      font-weight: bold;
    }

    .barcode-section {
      border: 1px solid #000;
      padding: 8px;
      margin-bottom: 5px;
      text-align: center;
    }

    .barcode-section svg {
      max-width: 100%;
      height: auto;
    }

    .ma-van-don-section {
      border: 1px solid #000;
      padding: 12px 8px;
      margin-bottom: 5px;
      text-align: center;
      font-size: 14px;
      font-weight: bold;
    }

    .sender-section {
      border: 1px solid #000;
      padding: 8px;
      margin-bottom: 5px;
      font-size: 12px;
    }

    .sender-section .label-text {
      font-weight: bold;
      margin-bottom: 4px;
    }

    .sender-section .value-text {
      margin-bottom: 8px;
      font-size: 11px;
      min-height: 20px;
    }

    .recipient-section {
      border: 1px solid #000;
      margin-bottom: 5px;
      display: grid;
      grid-template-columns: 1fr 150px;
    }

    .recipient-left {
      border-right: 1px solid #000;
      padding: 8px;
      font-size: 12px;
    }

    .recipient-right {
      padding: 8px;
      text-align: center;
      display: flex;
      flex-direction: column;
      justify-content: center;
      font-size: 11px;
    }

    .recipient-left .label-text {
      font-weight: bold;
      margin-bottom: 4px;
      font-size: 11px;
    }

    .recipient-address {
      border: 1px solid #000;
      padding: 8px;
      margin-bottom: 5px;
      font-size: 12px;
      min-height: 80px;
    }

    .goods-section {
      border: 1px solid #000;
      margin-bottom: 5px;
      padding: 8px;
    }

    .goods-title {
      font-weight: bold;
      font-size: 11px;
      text-transform: uppercase;
      margin-bottom: 6px;
      border-bottom: 1px solid #000;
      padding-bottom: 3px;
    }

    .goods-row {
      display: flex;
      margin-bottom: 4px;
      font-size: 11px;
    }

    .goods-label {
      font-weight: bold;
      width: 120px;
      flex-shrink: 0;
    }

    .goods-value { flex: 1; }

    .bottom-section {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 5px;
      height: 80px;
    }

    .bottom-box {
      border: 1px solid #000;
      padding: 8px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      font-size: 11px;
    }

    .bottom-box .label-text {
      font-size: 9px;
      font-weight: bold;
      margin-bottom: 4px;
    }

    .bottom-box .value-text {
      font-size: 14px;
      font-weight: bold;
    }

    @media print {
      body { margin: 0; padding: 0; }
      .label { border: none; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="label">
    <div class="header">PostDB</div>

    <div class="barcode-section">
      <svg id="barcode"></svg>
    </div>

    <div class="ma-van-don-section">
      ${e.ma_van_don}
    </div>

    <div class="sender-section">
      <div class="label-text">Người gửi:</div>
      <div class="value-text">${e.ten_nguoi_gui||e.gui_ho_ten||"---"}</div>
      <div class="label-text">Số điện thoại:</div>
      <div class="value-text">${d(e.sdt_nguoi_gui||e.gui_sdt)}</div>
      <div class="label-text">Địa chỉ:</div>
      <div class="value-text" style="font-size:10px;">${s([e.dia_chi_gui,e.gui_phuong_xa,e.gui_quan_huyen,e.gui_tinh_thanh].filter(Boolean).join(", "))}</div>
    </div>

    <div class="recipient-section">
      <div class="recipient-left">
        <div class="label-text">Người nhận</div>
        <div class="value-text" style="font-size:13px; font-weight:bold; margin-bottom:8px;">${e.ten_nguoi_nhan}</div>
        <div class="label-text">Số điện thoại</div>
        <div class="value-text">${d(e.sdt_nguoi_nhan)}</div>
      </div>
    </div>

    <div class="recipient-address">
      ${s([e.dia_chi_nhan,e.xa_nhan_ten,e.ten_tinh].filter(Boolean).join(", "))}
    </div>

    <div class="goods-section">
      <div class="goods-title">Thông tin hàng hóa</div>
      <div class="goods-row">
        <div class="goods-label">Loại:</div>
        <div class="goods-value">${e.ten_loai||"---"}</div>
      </div>
      <div class="goods-row">
        <div class="goods-label">Dịch vụ:</div>
        <div class="goods-value">${e.ten_dich_vu||"---"}</div>
      </div>

      <div class="goods-row">
        <div class="goods-label">COD:</div>
        <div class="goods-value">${e.cod_tien_thu>0?(e.cod_tien_thu||0).toLocaleString("vi-VN")+"₫":"Không"}</div>
      </div>
      <div class="goods-row">
        <div class="goods-label">Cước phí:</div>
        <div class="goods-value">${(e.cuoc_phi||0).toLocaleString("vi-VN")}₫</div>
      </div>
    </div>

    <div class="bottom-section">
      <div class="bottom-box">
        <div class="label-text">Trọng lượng</div>
        <div class="value-text">${e.trong_luong_thuc||0}</div>
        <div style="font-size:9px;">KG</div>
      </div>
      <div class="bottom-box">
        <div class="label-text">COD</div>
        <div class="value-text">${e.cod_tien_thu>0?"CÓ":"KHÔNG"}</div>
      </div>
      <div class="bottom-box">
        <div class="label-text">Ngày tạo đơn</div>
        <div class="value-text" style="font-size:12px;">${new Date(e.thoi_gian_tao).toLocaleDateString("vi-VN")}</div>
      </div>
    </div>
  </div>

  <script>
    function initBarcode() {
      JsBarcode("#barcode", "${e.ma_van_don}", {
        format: "CODE128",
        width: 3,
        height: 100,
        displayValue: false,
        margin: 10
      });
      setTimeout(function() {
        window.print();
      }, 500);
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initBarcode);
    } else {
      initBarcode();
    }
  <\/script>
</body>
</html>
  `,l=window.open("","","height=800,width=1000");l.document.write(i),l.document.close()}const o=k(()=>r.donHang);return(e,i)=>(b(),h(z,{to:"body"},[a(w,{name:"fade"},{default:u(()=>[t("div",{class:"fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4",onClick:i[1]||(i[1]=y(l=>p("close"),["self"]))},[t("div",j,[t("div",C,[i[3]||(i[3]=t("h2",{class:"text-xl font-bold text-slate-900"},"Xem trước in đơn hàng",-1)),t("div",N,[t("button",{onClick:m,class:"flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-medium transition"},[a(g(D),{size:18}),i[2]||(i[2]=_(" In ",-1))]),t("button",{onClick:i[0]||(i[0]=l=>p("close")),class:"flex items-center justify-center w-10 h-10 rounded-lg hover:bg-slate-100 transition"},[a(g($),{size:20})])])]),t("div",B,[t("div",H,[i[18]||(i[18]=t("div",{style:{border:"1px solid #000",padding:"8px","margin-bottom":"5px","font-size":"16px","font-weight":"bold"}}," PostDB ",-1)),i[19]||(i[19]=t("div",{style:{border:"1px solid #000",padding:"8px","margin-bottom":"5px","text-align":"center",height:"100px",display:"flex","align-items":"center","justify-content":"center",background:"#f9f9f9"}},[t("div",{style:{"font-size":"12px",color:"#999"}},"Mã vạch sẽ hiển thị khi in")],-1)),t("div",L,n(o.value.ma_van_don),1),t("div",S,[i[4]||(i[4]=t("div",{style:{"font-weight":"bold","margin-bottom":"4px"}},"Người gửi:",-1)),t("div",T,n(o.value.ten_nguoi_gui||o.value.gui_ho_ten||"---"),1),i[5]||(i[5]=t("div",{style:{"font-weight":"bold","margin-bottom":"4px"}},"Số điện thoại:",-1)),t("div",V,n(d(o.value.sdt_nguoi_gui||o.value.gui_sdt)),1),i[6]||(i[6]=t("div",{style:{"font-weight":"bold","margin-bottom":"4px"}},"Địa chỉ:",-1)),t("div",P,n(s([o.value.dia_chi_gui,o.value.gui_phuong_xa,o.value.gui_quan_huyen,o.value.gui_tinh_thanh].filter(Boolean).join(", "))),1)]),t("div",O,[i[7]||(i[7]=t("div",{style:{"font-weight":"bold","margin-bottom":"4px","font-size":"11px"}},"Người nhận",-1)),t("div",I,n(o.value.ten_nguoi_nhan),1),i[8]||(i[8]=t("div",{style:{"font-weight":"bold","margin-bottom":"4px","font-size":"11px"}},"Số điện thoại",-1)),t("div",K,n(d(o.value.sdt_nguoi_nhan)),1)]),t("div",M,n(s([o.value.dia_chi_nhan,o.value.xa_nhan_ten,o.value.ten_tinh].filter(Boolean).join(", "))),1),t("div",G,[i[13]||(i[13]=t("div",{style:{"font-weight":"bold","font-size":"10px","text-transform":"uppercase","margin-bottom":"6px","border-bottom":"1px solid #000","padding-bottom":"3px"}}," Thông tin hàng hóa ",-1)),t("div",q,[i[9]||(i[9]=t("div",{style:{"font-weight":"bold",width:"120px","flex-shrink":"0"}},"Loại:",-1)),t("div",null,n(o.value.ten_loai||"---"),1)]),t("div",A,[i[10]||(i[10]=t("div",{style:{"font-weight":"bold",width:"120px","flex-shrink":"0"}},"Dịch vụ:",-1)),t("div",null,n(o.value.ten_dich_vu||"---"),1)]),t("div",E,[i[11]||(i[11]=t("div",{style:{"font-weight":"bold",width:"120px","flex-shrink":"0"}},"COD:",-1)),t("div",null,n(o.value.cod_tien_thu>0?(o.value.cod_tien_thu||0).toLocaleString("vi-VN")+"₫":"Không"),1)]),t("div",J,[i[12]||(i[12]=t("div",{style:{"font-weight":"bold",width:"120px","flex-shrink":"0"}},"Cước phí:",-1)),t("div",null,n((o.value.cuoc_phi||0).toLocaleString("vi-VN"))+"₫",1)])]),t("div",X,[t("div",F,[i[14]||(i[14]=t("div",{style:{"font-size":"9px","font-weight":"bold","margin-bottom":"4px"}},"Trọng lượng",-1)),t("div",U,n(o.value.trong_luong_thuc||0),1),i[15]||(i[15]=t("div",{style:{"font-size":"9px"}},"KG",-1))]),t("div",W,[i[16]||(i[16]=t("div",{style:{"font-size":"9px","font-weight":"bold","margin-bottom":"4px"}},"COD",-1)),t("div",Y,n(o.value.cod_tien_thu>0?"CÓ":"KHÔNG"),1)]),t("div",Q,[i[17]||(i[17]=t("div",{style:{"font-size":"9px","font-weight":"bold","margin-bottom":"4px"}},"Ngày tạo đơn",-1)),t("div",R,n(new Date(o.value.thoi_gian_tao).toLocaleDateString("vi-VN")),1)])])])])])])]),_:1})]))}},nt=f(Z,[["__scopeId","data-v-e64000ef"]]);export{ot as C,nt as P,D as a};
