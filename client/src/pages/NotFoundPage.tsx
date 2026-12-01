import React from 'react';
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { FileQuestion } from "lucide-react";

const NotFoundPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center bg-white px-4 py-24 text-center">
      <FileQuestion className="h-20 w-20 text-gray-300" strokeWidth={1.5} />
      <h1 className="mt-6 text-2xl font-bold text-gray-900">
        {t("errors.notFound")}
      </h1>
      <p className="mt-2 text-base text-gray-600">
        {t("errors.notFoundDesc")}
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2"
      >
        {t("errors.goHome")}
      </Link>
    </div>
  );
};

export default NotFoundPage;
