import React from 'react';
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

const ForDonorsPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="bg-white py-16">
      <div className="mx-auto max-w-3xl px-4">
        <h1 className="text-3xl font-bold text-gray-900">
          {t("forDonors.title")}
        </h1>
        <p className="mt-2 text-base font-medium text-gray-500">
          {t("forDonors.subtitle")}
        </p>
        <p className="mt-6 text-base text-gray-700">
          {t("forDonors.intro")}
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
                {t(`forDonors.step${n}`)}
              </span>
            </li>
          ))}
        </ol>

        <div className="mt-10">
          <Link
            to="/register"
            className="inline-block rounded bg-green-700 px-6 py-3 text-sm font-semibold text-white hover:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2"
          >
            {t("home.ctaDonor")}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForDonorsPage;
