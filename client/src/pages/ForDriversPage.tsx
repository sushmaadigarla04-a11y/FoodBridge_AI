import React from 'react';
import { useTranslation } from "react-i18next";

const ForDriversPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="bg-white py-16">
      <div className="mx-auto max-w-3xl px-4">
        <h1 className="text-3xl font-bold text-gray-900">
          {t("forDrivers.title")}
        </h1>
        <p className="mt-2 text-base font-medium text-gray-500">
          {t("forDrivers.subtitle")}
        </p>
        <p className="mt-6 text-base text-gray-700">
          {t("forDrivers.intro")}
        </p>

        <ol className="mt-10 space-y-4">
          {[1, 2, 3, 4, 5].map((n) => (
            <li
              key={n}
              className="flex gap-4 rounded border border-gray-200 bg-white p-5"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-green-700 text-sm font-bold text-white">
                {n}
              </span>
              <span className="text-sm text-gray-700">
                {t(`forDrivers.step${n}`)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
};

export default ForDriversPage;
