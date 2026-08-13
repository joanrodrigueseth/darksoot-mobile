import type { ImageSourcePropType } from 'react-native';

export type CoverId =
  | 'cover_01'
  | 'cover_02'
  | 'cover_03'
  | 'cover_04'
  | 'cover_05'
  | 'cover_06'
  | 'cover_07'
  | 'cover_08'
  | 'cover_09'
  | 'cover_10'
  | 'cover_11'
  | 'cover_12'
  | 'cover_13'
  | 'cover_14'
  | 'cover_15'
  | 'cover_16'
  | 'cover_17'
  | 'cover_18'
  | 'cover_19'
  | 'cover_20'
  | 'cover_21'
  | 'cover_22'
  | 'cover_23'
  | 'cover_24'
  | 'cover_25'
  | 'cover_26'
  | 'cover_27'
  | 'cover_28'
  | 'cover_29'
  | 'cover_30'
  | 'cover_31'
  | 'cover_32'
  | 'cover_33'
  | 'cover_34';

export type ProfileCover = {
  id: CoverId;
  priceGems: number;
  image: ImageSourcePropType;
};

export const COVER_PRICE = 15;

export const PROFILE_COVERS: ProfileCover[] = [
  { id: 'cover_01', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_01.jpg') },
  { id: 'cover_02', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_02.jpg') },
  { id: 'cover_03', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_03.jpg') },
  { id: 'cover_04', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_04.jpg') },
  { id: 'cover_05', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_05.jpg') },
  { id: 'cover_06', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_06.jpg') },
  { id: 'cover_07', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_07.jpg') },
  { id: 'cover_08', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_08.jpg') },
  { id: 'cover_09', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_09.jpg') },
  { id: 'cover_10', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_10.jpg') },
  { id: 'cover_11', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_11.jpg') },
  { id: 'cover_12', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_12.jpg') },
  { id: 'cover_13', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_13.jpg') },
  { id: 'cover_14', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_14.jpg') },
  { id: 'cover_15', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_15.jpg') },
  { id: 'cover_16', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_16.jpg') },
  { id: 'cover_17', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_17.jpg') },
  { id: 'cover_18', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_18.jpg') },
  { id: 'cover_19', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_19.jpg') },
  { id: 'cover_20', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_20.jpg') },
  { id: 'cover_21', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_21.jpg') },
  { id: 'cover_22', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_22.jpg') },
  { id: 'cover_23', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_23.jpg') },
  { id: 'cover_24', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_24.jpg') },
  { id: 'cover_25', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_25.jpg') },
  { id: 'cover_26', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_26.jpg') },
  { id: 'cover_27', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_27.jpg') },
  { id: 'cover_28', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_28.jpg') },
  { id: 'cover_29', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_29.jpg') },
  { id: 'cover_30', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_30.jpg') },
  { id: 'cover_31', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_31.jpg') },
  { id: 'cover_32', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_32.jpg') },
  { id: 'cover_33', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_33.jpg') },
  { id: 'cover_34', priceGems: COVER_PRICE, image: require('../../assets/covers/cover_34.jpg') },
];

export function getProfileCover(
  id: CoverId | string | null | undefined,
): ProfileCover | null {
  if (!id) return null;
  return PROFILE_COVERS.find((c) => c.id === id) ?? null;
}
