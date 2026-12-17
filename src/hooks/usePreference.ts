import {useQuery, useQueryClient} from '@tanstack/react-query';
import {getMemberPreference, putMemberPreference} from '../api/member-api';
import useMemberStore from '../store/useMemberStore';
import type {
  MemberPreference,
  SingGender,
  VocalRange,
} from '../types/userInfo';

type Saved = {
  vocalRange: VocalRange | null;
  preferEasy: boolean | null;
  tags?: string[];
  singGender?: SingGender;
};

export const decideShouldAsk = ({
  loggedIn,
  status,
  data,
}: {
  loggedIn: boolean;
  status: string;
  data?: MemberPreference;
}) => loggedIn && status === 'success' && data?.answered === false;

const usePreference = () => {
  const queryClient = useQueryClient();
  // provider is set at login and cleared at logout (same store the settings screen uses)
  const loggedIn = !!useMemberStore(state => state.provider);

  const {data, status} = useQuery({
    queryKey: ['memberPreference'],
    queryFn: getMemberPreference,
    retry: false, // old server answers 404; do not retry
  });

  const save = async (p: Saved): Promise<boolean> => {
    try {
      await putMemberPreference(p);
      // keep stored tags when this save omitted them (server does the same)
      queryClient.setQueryData<MemberPreference>(['memberPreference'], old => ({
        ...old,
        ...p,
        tags: p.tags ?? old?.tags ?? [],
        singGenderChosen: !!p.singGender || old?.singGenderChosen,
        answered: true,
      }));
      // home sing-now list depends on the saved taste
      queryClient.invalidateQueries({queryKey: ['memberPreference']});
      queryClient.invalidateQueries({queryKey: ['singNow']});
      return true;
    } catch {
      // never block the search on a failed save
      return false;
    }
  };

  const skip = () => save({vocalRange: null, preferEasy: null});

  return {
    preference: data,
    shouldAsk: decideShouldAsk({loggedIn, status, data}),
    save,
    skip,
  };
};

export default usePreference;
