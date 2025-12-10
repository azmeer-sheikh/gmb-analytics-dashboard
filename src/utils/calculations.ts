import { Keyword, GMBRanking } from '../types';

export const calculateTopThreeOpportunity = (monthlySearches: number): number => {
  return monthlySearches * 0.35;
};

export const calculateMyCurrentTraffic = (
  monthlySearches: number,
  myRankShare: number
): number => {
  return monthlySearches * (myRankShare / 100);
};

export const calculateLostTraffic = (
  monthlySearches: number,
  myRankShare: number
): number => {
  const opportunity = calculateTopThreeOpportunity(monthlySearches);
  const myTraffic = calculateMyCurrentTraffic(monthlySearches, myRankShare);
  return opportunity - myTraffic;
};

export const calculateLostRevenue = (
  lostTraffic: number,
  avgJobSize: number
): number => {
  return lostTraffic * avgJobSize;
};

export const calculateYearlyRevenue = (monthlyRevenue: number): number => {
  return monthlyRevenue * 12;
};

export const getMyRankingForKeyword = (
  keywordId: string,
  rankings: GMBRanking[]
): GMBRanking | undefined => {
  return rankings.find((r) => r.keywordId === keywordId && r.isMyBusiness);
};

export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

export const formatNumber = (value: number): string => {
  return new Intl.NumberFormat('en-US').format(Math.round(value));
};

export const calculateKeywordMetrics = (
  keyword: Keyword,
  rankings: GMBRanking[]
) => {
  const myRanking = getMyRankingForKeyword(keyword.id, rankings);
  const myRankShare = myRanking?.trafficShare || 0;

  const opportunity = calculateTopThreeOpportunity(keyword.monthlySearches);
  const myTraffic = calculateMyCurrentTraffic(keyword.monthlySearches, myRankShare);
  const lostTraffic = calculateLostTraffic(keyword.monthlySearches, myRankShare);
  const lostMonthlyRevenue = calculateLostRevenue(lostTraffic, keyword.avgJobSize);
  const lostYearlyRevenue = calculateYearlyRevenue(lostMonthlyRevenue);
  const totalRevenuePotential = opportunity * keyword.avgJobSize;

  return {
    opportunity,
    myTraffic,
    myRankShare,
    lostTraffic,
    lostMonthlyRevenue,
    lostYearlyRevenue,
    totalRevenuePotential,
    myRanking,
  };
};
