jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
import React from 'react';
import TestRenderer, {act} from 'react-test-renderer';
import {PreferenceSheet} from '../src/components/message/PreferenceSheet';
import {createSearchFlow} from '../src/hooks/searchFlow';

const setup = (initial?: Parameters<typeof PreferenceSheet>[0]['initial']) => {
  const onSave = jest.fn();
  const onSkip = jest.fn();
  const onClose = jest.fn();
  let r: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(
      <PreferenceSheet
        visible
        initial={initial}
        onSave={onSave}
        onSkip={onSkip}
        onClose={onClose}
      />,
    );
  });
  const press = (id: string) =>
    act(() => {
      r.root.findByProps({testID: id}).props.onPress();
    });
  return {r: r!, onSave, onSkip, onClose, press};
};

it('shows the exact copy', () => {
  const {r} = setup();
  const json = JSON.stringify(r.toJSON());
  [
    '노래 취향을 알려주세요',
    '고음 자신 있어요',
    '보통이에요',
    '저음이 편해요',
    '쉬운 곡이 좋아요',
    '저장하고 검색',
    '건너뛰기',
  ].forEach(s => expect(json).toContain(s));
});

it('saves the picked vocal range', () => {
  const {onSave, press} = setup();
  press('pref-high');
  press('pref-save');
  expect(onSave).toHaveBeenCalledWith({vocalRange: 'high', preferEasy: false});
});

it('pressing the same chip twice clears it', () => {
  const {onSave, press} = setup();
  press('pref-high');
  press('pref-high');
  press('pref-save');
  expect(onSave).toHaveBeenCalledWith({vocalRange: null, preferEasy: false});
});

it('switch sets preferEasy', () => {
  const {r, onSave, press} = setup();
  act(() => {
    r.root.findByProps({testID: 'pref-easy'}).props.onValueChange(true);
  });
  press('pref-save');
  expect(onSave).toHaveBeenCalledWith({vocalRange: null, preferEasy: true});
});

it('skip calls onSkip', () => {
  const {onSkip, press} = setup();
  press('pref-skip');
  expect(onSkip).toHaveBeenCalledTimes(1);
});

describe('search flow', () => {
  it('searches right away when not asking', () => {
    const run = jest.fn();
    const open = jest.fn();
    createSearchFlow(run).start('발라드', false, open);
    expect(run).toHaveBeenCalledWith('발라드');
    expect(open).not.toHaveBeenCalled();
  });

  it('closing the sheet continues search', () => {
    const run = jest.fn();
    const open = jest.fn();
    const flow = createSearchFlow(run);
    flow.start('발라드', true, open);
    expect(open).toHaveBeenCalledTimes(1);
    expect(run).not.toHaveBeenCalled();
    flow.resume(); // close
    flow.resume(); // late save/skip must not search twice
    expect(run).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledWith('발라드');
  });
});

it('selected chip label uses ACCENT and bold', () => {
  const {designatedColor} = require('../src/constants');
  const CustomText = require('../src/components/text/CustomText').default;
  let r: any;
  act(() => {
    r = TestRenderer.create(
      <PreferenceSheet
        visible
        onSave={jest.fn()}
        onSkip={jest.fn()}
        onClose={jest.fn()}
      />,
    );
  });
  act(() => r.root.findByProps({testID: 'pref-high'}).props.onPress());
  const label = r.root
    .findByProps({testID: 'pref-high'})
    .findAllByType(CustomText)[0];
  expect(label.props.style.color).toBe(designatedColor.ACCENT);
  expect(label.props.style.fontWeight).toBe('bold');
});

describe('taste tags', () => {
  const setupTags = (props: object = {showTags: true}) => {
    const onSave = jest.fn();
    let r: any;
    act(() => {
      r = TestRenderer.create(
        <PreferenceSheet
          visible
          onSave={onSave}
          onSkip={jest.fn()}
          onClose={jest.fn()}
          {...props}
        />,
      );
    });
    const press = (id: string) =>
      act(() => r.root.findByProps({testID: id}).props.onPress());
    return {r, onSave, press};
  };

  it('picks at most 3 tags and passes them to onSave', () => {
    const {onSave, press} = setupTags();
    ['ballads', 'breakup', 'carol', 'duet'].forEach(k =>
      press(`pref-tag-${k}`),
    );
    press('pref-save');
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({tags: ['ballads', 'breakup', 'carol']}),
    );
  });

  it('pressing a picked tag removes it; initialTags are preselected', () => {
    const {onSave, press} = setupTags({showTags: true, initialTags: ['pop']});
    press('pref-tag-pop');
    press('pref-tag-jpop');
    press('pref-save');
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({tags: ['jpop']}),
    );
  });

  it('hides tags and omits the tags key when showTags is off', () => {
    const {r, onSave, press} = setupTags({});
    expect(r.root.findAllByProps({testID: 'pref-tag-pop'})).toHaveLength(0);
    press('pref-save');
    expect(onSave.mock.calls[0][0]).not.toHaveProperty('tags');
  });
});

describe('sing gender', () => {
  it('shows the row on top with three choices', () => {
    const {r} = setup();
    const json = JSON.stringify(r.toJSON());
    ['주로 부르는 노래', '남자 노래', '여자 노래', '상관없음'].forEach(s =>
      expect(json).toContain(s),
    );
    expect(json.indexOf('주로 부르는 노래')).toBeLessThan(
      json.indexOf('고음 자신 있어요'),
    );
  });

  it('pre-selects the server value and saves it', () => {
    const {onSave, press} = setup({
      vocalRange: null,
      preferEasy: null,
      singGender: 'male',
    });
    press('pref-save');
    expect(onSave).toHaveBeenCalledWith({
      vocalRange: null,
      preferEasy: false,
      singGender: 'male',
    });
  });

  it('saves the picked choice and never clears it by pressing twice', () => {
    const {onSave, press} = setup();
    press('pref-sing-female');
    press('pref-sing-female');
    press('pref-save');
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({singGender: 'female'}),
    );
  });
});
