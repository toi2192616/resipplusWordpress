// Noi dung thuong hieu dung chung cho trang chu (khoi "Cham soc noi ban o") va trang Ve chung toi:
// 4 diem khac biet + Tam nhin / Phuong cham / Su menh. Lay theo trang chu + page-about.php cua theme WP Resi (rut gon), ban JA kinh ngu.
// Sua chu o day -> ca 2 trang cung doi.

/** [[tieu de, mo ta], x4] - "Property Plus co gi khac biet?" */
export const diffItems = (t) => [
  [t('Mạng lưới căn hộ đa dạng', 'A wide network of homes', '幅広い物件ネットワーク'), t('Chúng tôi quản lý mạng lưới căn hộ rộng khắp Hà Nội, đa dạng loại hình và mức ngân sách, đáp ứng nhu cầu của nhiều nhóm khách hàng.', 'We manage homes across Hanoi, in many types and at many budgets, for every kind of household.', 'ハノイ全域で、さまざまなタイプ・ご予算の物件を管理しており、幅広いご要望にお応えいたします。')],
  [t('Dịch vụ cá nhân hóa tiêu chuẩn 5 sao', 'Personal, five-star service', '一人ひとりに合わせた五つ星のサービス'), t('Am hiểu văn hóa từng quốc gia, chúng tôi cá nhân hóa dịch vụ tới từng khách hàng.', 'We understand the culture each client comes from and shape the service around them.', 'お客様それぞれの国の文化を理解し、お一人おひとりに合わせたサービスをご提供いたします。')],
  [t('Ứng dụng công nghệ', 'Technology behind every listing', 'テクノロジーの活用'), t('Nền tảng công nghệ riêng giúp quản lý số lượng lớn căn hộ với tốc độ và độ chính xác cao.', 'Our own platform manages a large inventory of homes quickly and accurately.', '自社開発のシステムで、多数の物件を迅速かつ正確に管理しております。')],
  [t('Văn hóa phục vụ tận tâm', 'Care in every detail', '心のこもったおもてなし'), t('Ở Property Plus, chúng tôi luôn dành trọn sự tận tâm đến từng khách hàng.', 'At Property Plus, every client receives our full attention.', 'プロパティプラスでは、すべてのお客様に誠心誠意お応えいたします。')],
];

/** [[nhan, noi dung], x3] - Tam nhin, Phuong cham, Su menh */
export const vmmItems = (t) => [
  [t('Tầm nhìn', 'Vision', 'ビジョン'), t('Trở thành công ty số 1 Việt Nam về giải pháp nhà ở trọn gói cho người nước ngoài, với dịch vụ quản gia chuyên nghiệp tiêu chuẩn 5 sao.', 'To be Vietnam’s leading provider of complete housing for foreigners, with professional five-star housekeeping.', '外国人の方向けの総合的な住まいのソリューションで、五つ星水準のプロフェッショナルな管理サービスを備えたベトナムNo.1の企業を目指しております。')],
  [t('Phương châm', 'Motto', 'モットー'), t('Mang đến cho những người bạn quốc tế không gian sống đầy đủ tiện nghi, thoải mái và cảm giác được chào đón ngay từ khi bước qua cánh cửa.', 'To give our international friends a comfortable, well-equipped home that feels welcoming from the moment they open the door.', '海外からお越しの皆様に、快適で設備の整った、扉を開けた瞬間から歓迎を感じられる住まいをお届けいたします。')],
  [t('Sứ mệnh', 'Mission', 'ミッション'), t('Mang lại lợi ích cho cả chủ nhà và khách thuê, nâng cao thu nhập cho người lao động, góp phần phát triển kinh tế Việt Nam.', 'To benefit owners and tenants alike, raise our people’s income and contribute to Vietnam’s economy.', 'オーナー様と入居者様の双方に価値をお届けし、社員の収入を高め、ベトナム経済の発展に貢献いたします。')],
];
