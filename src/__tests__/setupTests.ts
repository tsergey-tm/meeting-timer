import i18n from "../localization/i18n.ts";
import '@testing-library/jest-dom/vitest';

// Принудительно переключаем на английский перед запуском тестов
void i18n.changeLanguage('en');
